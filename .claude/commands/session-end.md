Close a working session for UniFi Config Guard. Follow these steps exactly:

1. **Run the full test suite** from the repo root:
   ```
   npm test
   ```
   Report: pass/fail count, any failing tests, coverage vs targets (connector 80%, diff-engine 85%, storage 70%).

2. **Update CLAUDE.md**:
   - Tick any completed tasks in **Current Sprint**
   - Add new entries to **Key Decisions Log** (date, decision, rationale) for any decisions made this session
   - Update **Open Items** — mark resolved items with date, add any new items discovered
   - Update the `Last updated:` date at the top

3. **Update the relevant module file** if decisions were made in that domain (SOFTWARE.md, API.md, COMPLIANCE.md, etc.)

4. **Update `.planning/STATE.md`**:
   - Record any new decisions made this session
   - Update or resolve any blockers
   - Note what is in-flight (started but not finished)

5. **Update `CHANGELOG.md`**:
   - Add a new entry at the top with today's date and session number
   - Format: what was built, what was documented, what was attempted but incomplete, key decisions, key open items added

6. **Commit all changes**:
   ```
   git add -A && git commit -m "docs: session end update — [brief description of what was done]"
   ```
   If code was written, use `feat:` or `fix:` prefix instead.

7. **Push to GitHub**:
   ```
   git push origin main
   ```

8. **Show Zac what changed** — list every file that was modified and summarise what changed in each. Ask: "Does this look right?"

**Never update silently. Always show Zac what changed and get confirmation before ending.**
