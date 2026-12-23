# Roles

Kiln has three roles. Boundaries are strict by design.

## Builder

Usually an AI agent.

**Can:**
- Create and modify code in a worktree / branch
- Propose changes
- Respond to review feedback
- Trigger CI

**Cannot:**
- Merge to main
- Approve high-risk actions
- Modify harness configuration
- Bypass review requirements

## QA / Reviewer

AI or human-assisted.

**Can:**
- Review code for quality, patterns, risks
- Request changes
- Mark a loop as needing fixes
- Comment on evidence (CI, tests, diffs)

**Cannot:**
- Merge to main
- Approve final merge
- Change role permissions
- Directly modify production config

## Human

Final decision maker.

**Can:**
- Merge when the loop is green
- Approve high-risk / destructive actions
- Override or stop a loop
- Adjust harness settings
- Assign roles

**Cannot:**
- Be bypassed for merge
- Be required to write every line of code

## Summary

| Action                    | Builder | QA | Human |
|---------------------------|---------|----|-------|
| Write / edit code         | Yes     | No | Yes   |
| Request changes           | No      | Yes| Yes   |
| Mark green                | No      | No | Yes   |
| Merge                     | No      | No | Yes   |
| Approve high-risk action  | No      | No | Yes   |
| Change harness config     | No      | No | Yes   |
