Execute a planned feature using the plan file. The feature name is: $ARGUMENTS

Follow these steps:

1. **Read the plan**: Load `.planning/$ARGUMENTS-PLAN.md`. If it does not exist, stop and say: "No plan found for '$ARGUMENTS'. Run /plan-feature $ARGUMENTS first."

2. **Confirm with Zac** before starting: state what you're about to build (tasks list), and ask for a go-ahead.

3. **Execute tasks in order** — for each task in the plan:

   a. **Write tests first** (TDD — required by SOFTWARE.md):
      - Write the test file before any implementation
      - Confirm the test fails (red)
   
   b. **Implement the feature**:
      - Write only the code needed to make the test pass
      - No `any` types, no `console.log`, explicit return types on all functions
      - Use `pino` for logging, not console
      - Use existing error types from `packages/connector/src/errors.ts` where applicable
   
   c. **Make the test pass** (green):
      - Run: `npm test --workspace packages/[package-name]`
      - Fix until green
   
   d. **Commit immediately**:
      ```
      git add [specific files only — never git add -A for code commits]
      git commit -m "feat([package]): [task name]"
      ```
   
   e. **Move to next task**

4. **After all tasks complete**:
   - Run full test suite: `npm test`
   - Check coverage meets the target for this package
   - Update `.planning/STATE.md` — mark this feature as complete
   - Run `/verify-feature $ARGUMENTS` to confirm acceptance criteria are met

5. **Report to Zac**:
   - What was built (task by task)
   - Test results and coverage
   - Any deviations from the plan and why
   - What should happen next
