import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await req.json()) as {
    host?: string;
    username?: string;
    password?: string;
  };

  const { host, username, password } = body;
  if (!host?.trim() || !username?.trim() || !password?.trim()) {
    return NextResponse.json({ error: "All fields are required" }, { status: 400 });
  }

  // Normalise host — strip trailing slash
  const normalised = host.trim().replace(/\/$/, "");

  try {
    // Attempt cookie auth against the UniFi controller
    const loginRes = await fetch(`${normalised}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: username.trim(), password: password.trim() }),
      // Allow self-signed certs common on local controllers
      // @ts-expect-error — Node.js fetch extension
      agent: (() => {
        const https = require("https");
        return new https.Agent({ rejectUnauthorized: false });
      })(),
    });

    if (loginRes.ok || loginRes.status === 200) {
      return NextResponse.json({ success: true });
    }

    if (loginRes.status === 401 || loginRes.status === 403) {
      return NextResponse.json({ success: false, error: "Invalid username or password" });
    }

    return NextResponse.json({
      success: false,
      error: `Controller returned status ${loginRes.status}`,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (message.includes("ECONNREFUSED") || message.includes("ENOTFOUND")) {
      return NextResponse.json({ success: false, error: "Could not reach controller — check the URL" });
    }
    return NextResponse.json({ success: false, error: "Connection failed: " + message });
  }
}
