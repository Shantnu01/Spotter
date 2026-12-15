# Project Rules

## Dependencies & Imports
- Before adding a dependency, check the Python standard library, existing project utilities, and packages already installed in the virtual environment.
- Reuse existing tools when they can do the job cleanly.
- If a new package is necessary, explain why and ask before installing it.
- Remove any unused imports introduced by your changes.

## Editing Existing Files
- Only update the specific code block that needs changes.
- Do not remove, rewrite, or touch extra code, helpers, or existing comments in the file unless explicitly asked.

## Progress Log (`step.md`)
- Maintain `step.md` at the project root as a running log of completed steps.
- After completing any step or feature change, append an entry to `step.md` with:
  - **What we did**
  - **What we changed** (file paths & specific blocks)
  - **Why** (purpose / problem solved)
