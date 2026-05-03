Create a detailed implementation plan for a new feature. The feature name is: $ARGUMENTS

Follow these steps:

1. **Read context**:
   - Read `CLAUDE.md` (Current Sprint, architecture decisions)
   - Read `Technical/SOFTWARE.md` (code standards, package structure, test requirements)
   - Read `Technical/API.md` if the feature touches the UniFi connector or any API endpoint
   - Read `.planning/STATE.md` for active blockers or decisions affecting this feature

2. **Research existing code**:
   - Identify which package(s) in `packages/` this feature belongs to or will create
   - Find any existing code that can be reused (auth.ts, types.ts, errors.ts, etc.)
   - Identify what dependencies are already in package.json vs what needs to be added

3. **Draft the plan** — write it to `.planning/$ARGUMENTS-PLAN.md` with these sections:

   ```
   # Plan: [Feature Name]
   
   ## What this builds
   [1–2 sentences. What does it do? Who/what uses it?]
   
   ## Package
   [Which package: packages/connector, packages/diff-engine, etc. Create new if needed.]
   
   ## Acceptance criteria
   [Bullet list. What does "done" look like? Be specific enough that verify-feature can check it.]
   
   ## Tasks
   [Numbered list of atomic tasks. Each task = one commit. Ordered by dependency.]
   
   ### Task 1: [name]
   - Files to create/modify: [list]
   - What it does: [1 sentence]
   - Test: [what test proves this works]
   
   ### Task 2: [name]
   ...
   
   ## Test strategy
   - Unit tests: [what to mock, what to assert]
   - Integration tests: [manual steps against real UDM, if applicable]
   - Coverage target: [from SOFTWARE.md for this package]
   
   ## Dependencies
   - Blocked by: [any open items from CLAUDE.md that must be resolved first]
   - Depends on: [any other features or packages that must exist first]
   
   ## Open questions
   [Anything that needs Zac's decision before or during build]
   ```

4. **Present the plan to Zac** in plain English:
   - What you're going to build and why it matters
   - How many tasks, estimated complexity
   - Any open questions that need an answer before starting
   - Ask: "Does this look right? Should I start executing?"
