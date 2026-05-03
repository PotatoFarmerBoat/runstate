Verify that a completed feature meets its acceptance criteria. The feature name is: $ARGUMENTS

Follow these steps:

1. **Load the plan**: Read `.planning/$ARGUMENTS-PLAN.md`. If it does not exist, say: "No plan found for '$ARGUMENTS'. Cannot verify without acceptance criteria."

2. **Run the full test suite**:
   ```
   npm test
   ```
   Record: pass count, fail count, coverage percentage for the relevant package.

3. **Check coverage targets** (from SOFTWARE.md):
   - `packages/connector`: must be ≥ 80%
   - `packages/diff-engine`: must be ≥ 85%
   - `packages/storage`: must be ≥ 70%
   - Other packages: must be ≥ 70%

4. **Check each acceptance criterion** from the plan:
   For each bullet in the **Acceptance criteria** section, verify it is met. Mark each ✅ or ❌ with evidence.

5. **Manual smoke test** (if applicable):
   - If the feature involves the UniFi API, confirm the integration test in `packages/connector/src/__tests__/*.integration.ts` can be run manually against UDM at 192.168.0.1
   - Do NOT run integration tests in CI — manual only

6. **Report to Zac**:

   ```
   ## Verification: [Feature Name]
   
   ### Tests
   - Total: X passing, Y failing
   - Coverage: Z% (target: N%)
   
   ### Acceptance Criteria
   - ✅/❌ [criterion 1]
   - ✅/❌ [criterion 2]
   ...
   
   ### Result
   ✅ PASSED — ready to commit and move to next feature
   ❌ FAILED — [list what's missing]
   ```

7. **If FAILED**: identify which tasks need re-work and return to `/execute-feature $ARGUMENTS` for those tasks only.

8. **If PASSED**: update `.planning/STATE.md` to mark the feature complete, and suggest next feature based on `.planning/ROADMAP.md`.
