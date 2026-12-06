// Zone-based firewall policies, translated to and from the legacy rule shape.
//
// Why this exists. From UniFi Network 9.x a controller can run the zone-based
// firewall. Once it does, the legacy `rest/firewallrule` list is empty and
// every rule the operator wrote lives as a policy under
// `/v2/api/site/{site}/firewall-policies`, between a source zone and a
// destination zone. On 2026-12-06 the legacy list read `[]` on a controller
// holding 148 policies, so the gate saw no rules and its writes were refused.
//
// The callers (stan's linter and gate logic) speak the legacy rule shape:
// `ruleset`, `rule_index`, `src_address`, group and network ids. Rather than
// teach every caller a second model, this module presents policies in that
// shape and translates a legacy-shaped create back into a policy. Everything
// here is pure: no network, no clock, so it is unit-tested against a fixture
// captured from the live controller.

/**
 * Policies below this index are evaluated BEFORE the controller's predefined
 * policies for the zone pair; the rest run after them. The user policies of the
 * Internal -> Internal pair on this site all sit below it.
 */
export const SYSTEM_DEFINED_POLICY_INDEX = 30000;

/** zone_key pairs that stand in for a legacy ruleset. */
const RULESET_BY_PAIR = {
  "internal>internal": "LAN_IN",
  "internal>gateway": "LAN_LOCAL",
  "external>internal": "WAN_IN",
  "hotspot>internal": "GUEST_IN",
};

export function zoneTable(zones) {
  const byId = new Map(zones.map((z) => [z._id, z]));
  const byKey = new Map(zones.map((z) => [z.zone_key, z]));
  return { byId, byKey };
}

export function rulesetFor(srcKey, dstKey) {
  const key = `${srcKey}>${dstKey}`;
  return RULESET_BY_PAIR[key] ?? `ZONE_${String(srcKey).toUpperCase()}_${String(dstKey).toUpperCase()}`;
}

/** The zone pair a legacy ruleset name stands for, or null when it has none. */
export function pairForRuleset(ruleset, table) {
  const wanted = String(ruleset ?? "LAN_IN").toUpperCase();
  for (const [pair, name] of Object.entries(RULESET_BY_PAIR)) {
    if (name !== wanted) continue;
    const [srcKey, dstKey] = pair.split(">");
    const src = table.byKey.get(srcKey);
    const dst = table.byKey.get(dstKey);
    if (src && dst) return { src, dst };
  }
  return null;
}

const ACTION_OUT = { ALLOW: "accept", BLOCK: "drop", REJECT: "reject" };
const ACTION_IN = { accept: "ALLOW", drop: "BLOCK", reject: "REJECT" };

/**
 * One side of a policy as legacy fields.
 *
 * Anything that cannot be expressed is reported as an opaque network id rather
 * than as "any". The legacy reader treats a network id as "scoped, address
 * unknown", which is the safe reading. Guessing "any" would promote a narrow
 * rule to a terminal deny and put every new rule in the wrong place.
 */
function sideToLegacy(side) {
  const out = { address: "", groupIds: [], networkId: undefined, portGroupIds: [] };
  const target = side?.matching_target ?? "ANY";
  const opaque = (why) => {
    out.networkId = `unmapped:${why}`;
    return out;
  };
  if (target === "ANY") return out;
  if (target === "IP") {
    if (side.match_opposite_ips === true) return opaque("negated-ip");
    if (side.matching_target_type === "OBJECT" && side.ip_group_id) {
      out.groupIds = [side.ip_group_id];
      return out;
    }
    const ips = Array.isArray(side.ips) ? side.ips : [];
    if (ips.length === 0) return opaque("ip-empty");
    out.address = ips.join(",");
    return out;
  }
  if (target === "NETWORK") {
    if (side.match_opposite_networks === true) return opaque("negated-network");
    const ids = Array.isArray(side.network_ids) ? side.network_ids : [];
    if (ids.length === 0) return opaque("network-empty");
    out.networkId = ids[0];
    return out;
  }
  return opaque(String(target).toLowerCase());
}

/** Translates one policy to the legacy rule shape. */
export function policyToRule(policy, table) {
  const src = table.byId.get(policy.source?.zone_id);
  const dst = table.byId.get(policy.destination?.zone_id);
  const srcKey = src?.zone_key ?? `zone-${policy.source?.zone_id}`;
  const dstKey = dst?.zone_key ?? `zone-${policy.destination?.zone_id}`;
  const s = sideToLegacy(policy.source);
  const d = sideToLegacy(policy.destination);

  // Ports. A named port group rides in the destination group list, the way the
  // legacy model carried it, so a rule that names one is never read as "any port".
  const dstPorts = policy.destination ?? {};
  let dstPort = "";
  const dstGroupIds = [...d.groupIds];
  if (dstPorts.port_matching_type === "SPECIFIC" && dstPorts.port) {
    dstPort = `${dstPorts.match_opposite_ports === true ? "!" : ""}${dstPorts.port}`;
  } else if (dstPorts.port_matching_type === "OBJECT" && dstPorts.port_group_id) {
    dstGroupIds.push(dstPorts.port_group_id);
  }

  const states = new Set((policy.connection_states ?? []).map((x) => String(x).toUpperCase()));
  const respondOnly = policy.connection_state_type === "RESPOND_ONLY";
  const stateful = policy.connection_state_type !== undefined && policy.connection_state_type !== "ALL";

  const rule = {
    _id: policy._id,
    name: policy.name,
    ruleset: rulesetFor(srcKey, dstKey),
    rule_index: String(policy.index),
    action: ACTION_OUT[policy.action] ?? String(policy.action ?? "").toLowerCase(),
    enabled: policy.enabled !== false,
    protocol: policy.protocol ?? "all",
    protocol_match_excepted: policy.match_opposite_protocol === true,
    dst_port: dstPort,
    src_address: s.address,
    dst_address: d.address,
    src_firewallgroup_ids: s.groupIds,
    dst_firewallgroup_ids: dstGroupIds,
    state_new: stateful && states.has("NEW"),
    state_established: stateful && (respondOnly || states.has("ESTABLISHED")),
    state_related: stateful && (respondOnly || states.has("RELATED")),
    state_invalid: stateful && states.has("INVALID"),
    zone_pair: `${srcKey}>${dstKey}`,
    predefined: policy.predefined === true,
  };
  if (s.networkId !== undefined) rule.src_networkconf_id = s.networkId;
  if (d.networkId !== undefined) rule.dst_networkconf_id = d.networkId;
  return rule;
}

export class PolicyTranslationError extends Error {}

function sideFromLegacy(address, zoneId, isDestination, rule) {
  const base = {
    zone_id: zoneId,
    match_opposite_ips: false,
    match_opposite_ports: false,
    port_matching_type: "ANY",
  };
  if (!isDestination) base.match_mac = false;
  const groupIds = isDestination ? rule.dst_firewallgroup_ids : rule.src_firewallgroup_ids;
  if (Array.isArray(groupIds) && groupIds.length > 0) {
    throw new PolicyTranslationError(
      "Creating a policy from a firewall-group reference is not supported; use literal addresses.",
    );
  }
  const networkId = isDestination ? rule.dst_networkconf_id : rule.src_networkconf_id;
  if (networkId !== undefined && networkId !== "") {
    throw new PolicyTranslationError(
      "Creating a policy from a network reference is not supported; use literal addresses.",
    );
  }
  if (address === undefined || address === "") {
    return { ...base, matching_target: "ANY" };
  }
  const ips = String(address).split(",").map((x) => x.trim()).filter(Boolean);
  return { ...base, matching_target: "IP", matching_target_type: "SPECIFIC", ips };
}

/**
 * A legacy-shaped create body, as the policy the controller will accept.
 *
 * Only what the gate sends is supported: an accept or drop between two literal
 * addresses (or any), a protocol, one port expression. A body that carries more
 * than that is refused rather than silently narrowed or widened.
 */
export function ruleToPolicy(rule, table) {
  const pair = pairForRuleset(rule.ruleset ?? "LAN_IN", table);
  if (!pair) {
    throw new PolicyTranslationError(
      `Ruleset ${rule.ruleset} has no zone pair on this controller; refusing to guess one.`,
    );
  }
  const action = ACTION_IN[String(rule.action ?? "").toLowerCase()];
  if (!action) throw new PolicyTranslationError(`Unsupported action: ${rule.action}`);
  if (typeof rule.name !== "string" || rule.name.trim() === "") {
    throw new PolicyTranslationError("A policy needs a name.");
  }
  const source = sideFromLegacy(rule.src_address, pair.src._id, false, rule);
  const destination = sideFromLegacy(rule.dst_address, pair.dst._id, true, rule);
  const port = rule.dst_port === undefined || rule.dst_port === "" ? null : String(rule.dst_port);
  if (port !== null) {
    destination.port_matching_type = "SPECIFIC";
    destination.port = port;
  }
  return {
    name: rule.name,
    action,
    enabled: rule.enabled !== false,
    protocol: rule.protocol ?? "all",
    match_opposite_protocol: false,
    ip_version: "IPV4",
    connection_state_type: "ALL",
    connection_states: [],
    create_allow_respond: false,
    icmp_typename: "ANY",
    icmp_v6_typename: "ANY",
    logging: false,
    match_ip_sec: false,
    match_ip_sec_type: "MATCH_IP_SEC",
    schedule: { mode: "ALWAYS", repeat_on_days: [], time_all_day: false },
    source,
    destination,
  };
}

// ---------------------------------------------------------------------------
// Order
// ---------------------------------------------------------------------------

/** The user-defined policies of one zone pair, in evaluation order. */
export function pairPolicies(policies, srcZoneId, dstZoneId) {
  return policies
    .filter(
      (p) =>
        p.predefined !== true &&
        p.source?.zone_id === srcZoneId &&
        p.destination?.zone_id === dstZoneId,
    )
    .sort((a, b) => Number(a.index) - Number(b.index));
}

/** Splits an ordered id list into the two lists the reorder call takes. */
export function splitBands(ordered) {
  const before = [];
  const after = [];
  for (const p of ordered) {
    (Number(p.index) < SYSTEM_DEFINED_POLICY_INDEX ? before : after).push(p._id);
  }
  return { before, after };
}

/**
 * Where a new policy goes, as the two ordered id lists a reorder takes.
 *
 * `atIndex` means "insert here": the new policy is placed immediately before
 * the first existing policy whose index is at or above it, and everything from
 * there on moves down one. With no such policy it goes last in the band. A new
 * policy never changes the relative order of the ones already there, which is
 * the invariant the caller re-checks against the controller afterwards.
 */
export function planPlacement(existing, created, atIndex) {
  const others = existing
    .filter((p) => p._id !== created._id)
    .sort((a, b) => Number(a.index) - Number(b.index));
  const at = others.findIndex((p) => Number(p.index) >= atIndex);
  const pos = at === -1 ? others.length : at;
  const neighbour = others[pos] ?? others[pos - 1];
  // The new policy joins the band of the policy it lands next to. With none at
  // all it goes before the predefined policies, where the user policies live.
  const inAfterBand = neighbour !== undefined && Number(neighbour.index) >= SYSTEM_DEFINED_POLICY_INDEX;
  const before = [];
  const after = [];
  const place = (id, afterBand) => (afterBand ? after : before).push(id);
  const isAfter = (p) => Number(p.index) >= SYSTEM_DEFINED_POLICY_INDEX;
  for (const p of others.slice(0, pos)) place(p._id, isAfter(p));
  place(created._id, inAfterBand);
  for (const p of others.slice(pos)) place(p._id, isAfter(p));
  return { before, after, order: [...before, ...after] };
}

/** A move the planner refuses, carrying the HTTP status the service answers with. */
export class ZoneMoveError extends Error {
  constructor(status, error, detail) {
    super(detail ? `${error}: ${detail}` : error);
    this.status = status;
    this.error = error;
    this.detail = detail;
  }
}

/**
 * Plans "move policy `id` to just before policy `target.before`", or to the
 * top of its pair with `target.toTop`. Pure: it reads `policies`, the
 * controller's full raw list, and returns the two id lists a batch-reorder
 * takes. It writes nothing.
 *
 * The zone pair comes from the moved policy as the controller holds it, never
 * from the caller. Everything that is not the moved policy keeps its relative
 * order, so a move can change exactly one policy's precedence and nothing
 * else. Refused, with the status to answer:
 *
 * - a moved policy or anchor that is missing (404), predefined or protected
 *   (403), or an anchor in another zone pair (409);
 * - any policy in or into the band after the controller's predefined policies
 *   (409), because that changes precedence against policies the controller
 *   owns;
 * - a move that crosses a protected policy (403): a deny that jumps above the
 *   admin path cuts it as surely as deleting it would;
 * - a move that changes nothing (409).
 */
export function planMove(policies, id, target, { isProtected = () => false } = {}) {
  const moved = policies.find((p) => p._id === id);
  if (!moved) throw new ZoneMoveError(404, "no such policy", id);
  if (moved.predefined === true) {
    throw new ZoneMoveError(403, "predefined policy", `"${moved.name}" is owned by the controller.`);
  }
  if (isProtected(moved.name)) {
    throw new ZoneMoveError(403, "protected rule", `"${moved.name}" is on the protected admin path and is not movable.`);
  }
  if (Number(moved.index) >= SYSTEM_DEFINED_POLICY_INDEX) {
    throw new ZoneMoveError(409, "after-predefined band", `"${moved.name}" runs after the predefined policies; moving it is not supported.`);
  }
  const src = moved.source?.zone_id;
  const dst = moved.destination?.zone_id;
  const pair = pairPolicies(policies, src, dst);
  const others = pair.filter((p) => p._id !== id);

  let pos;
  if (target?.toTop === true && target.before === undefined) {
    pos = 0;
  } else if (typeof target?.before === "string" && target.toTop === undefined) {
    if (target.before === id) throw new ZoneMoveError(400, "anchor is the moved policy", id);
    const anchor = policies.find((p) => p._id === target.before);
    if (!anchor) throw new ZoneMoveError(404, "no such anchor", target.before);
    if (anchor.predefined === true) {
      throw new ZoneMoveError(403, "predefined anchor", `"${anchor.name}" is owned by the controller.`);
    }
    if (isProtected(anchor.name)) {
      throw new ZoneMoveError(403, "protected anchor", `"${anchor.name}" is on the protected admin path.`);
    }
    if (anchor.source?.zone_id !== src || anchor.destination?.zone_id !== dst) {
      throw new ZoneMoveError(409, "cross-pair move", `"${anchor.name}" is in another zone pair than "${moved.name}".`);
    }
    if (Number(anchor.index) >= SYSTEM_DEFINED_POLICY_INDEX) {
      throw new ZoneMoveError(409, "into the after-predefined band", `"${anchor.name}" runs after the predefined policies.`);
    }
    pos = others.findIndex((p) => p._id === anchor._id);
  } else {
    throw new ZoneMoveError(400, "bad target", 'give exactly one of {"before":"<policyId>"} or {"toTop":true}');
  }

  const ordered = [...others.slice(0, pos), moved, ...others.slice(pos)];
  const previous = pair.map((p) => p._id);
  const order = ordered.map((p) => p._id);
  if (order.join(">") === previous.join(">")) {
    throw new ZoneMoveError(409, "already in place", `"${moved.name}" is already there.`);
  }

  // Policies whose precedence against the moved one flips.
  const aboveBefore = new Set(previous.slice(0, previous.indexOf(id)));
  const aboveAfter = new Set(order.slice(0, pos));
  const crossed = others.filter((p) => aboveBefore.has(p._id) !== aboveAfter.has(p._id));
  const guarded = crossed.find((p) => isProtected(p.name));
  if (guarded) {
    throw new ZoneMoveError(403, "crosses a protected rule", `the move changes "${moved.name}"'s precedence against "${guarded.name}".`);
  }

  // The moved policy lands among before-band policies (or at the very top), so
  // the order stays one contiguous before band followed by the after band.
  const before = ordered.filter((p) => p._id === id || Number(p.index) < SYSTEM_DEFINED_POLICY_INDEX).map((p) => p._id);
  const after = ordered.filter((p) => p._id !== id && Number(p.index) >= SYSTEM_DEFINED_POLICY_INDEX).map((p) => p._id);
  return {
    src,
    dst,
    moved,
    previous,
    order: [...before, ...after],
    before,
    after,
    crossed: crossed.map((p) => p._id),
  };
}

/**
 * Every user policy's order within its own zone pair, keyed by pair. Used to
 * prove a write touched only the pair it meant to.
 */
export function pairOrders(policies) {
  const byPair = new Map();
  for (const p of policies) {
    if (p.predefined === true) continue;
    const k = `${p.source?.zone_id}>${p.destination?.zone_id}`;
    if (!byPair.has(k)) byPair.set(k, []);
    byPair.get(k).push(p);
  }
  return new Map(
    [...byPair].map(([k, list]) => [k, list.sort((a, b) => Number(a.index) - Number(b.index)).map((p) => p._id).join(">")]),
  );
}

/** Ids of a pair in evaluation order. */
export function orderIds(policies, srcZoneId, dstZoneId) {
  return pairPolicies(policies, srcZoneId, dstZoneId).map((p) => p._id);
}

/** Fields the controller owns and that must not count as a difference. */
export const POLICY_VOLATILE = new Set(["_id", "index", "hits", "last_hit", "site_id", "__v"]);

/** A policy as the controller will take it on a POST or PUT. */
export function stripPolicy(policy) {
  return Object.fromEntries(
    Object.entries(policy).filter(([k]) => !POLICY_VOLATILE.has(k)),
  );
}
