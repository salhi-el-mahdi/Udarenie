# Git conventions

How we write commits in this repository. This file holds the **rules**, not a list of past commits. For the history, run `git log --oneline -20`.

## Commit message format

```text
<type>(<scope>): <description> (UDA-nn)
```

Example: `feat(epub-adapter): add a script to annotate an EPUB file (UDA-12)`

### Types

| Type       | Use it for                                              |
| ---------- | ------------------------------------------------------- |
| `feat`     | New behaviour that users or other code can use          |
| `fix`      | A bug fix                                               |
| `test`     | Tests only, no change to the code under test            |
| `docs`     | Documentation only (`docs/`, README, course chapters)   |
| `style`    | Formatting only, no change in behaviour (Prettier runs) |
| `refactor` | Restructuring code without changing its behaviour       |
| `chore`    | Tooling, configuration, dependencies                    |

### Scopes

`stress-engine`, `api`, `epub-adapter`. Leave the scope out for changes that touch the whole repository (`chore`, `style`, `docs`).

### Rules

1. **One purpose per commit.** Formatting, tooling and features never share a commit.
2. Lowercase description, imperative mood ("add", not "added"), no full stop, and about 72 characters or fewer.
3. Always end with the Jira key, `(UDA-nn)`.
4. A feature and the tests written for it may go in one commit. Tests added later for existing behaviour use `test:`.
5. `pnpm check` passes before you commit.

## Order for mixed work

When a task needs tooling, a formatting run and a feature, commit in this order:

1. `chore: ...` (tool setup, no effect on code)
2. `style: ...` (the formatting run, nothing else)
3. `feat: ...` (the real change, new files and logic)

A formatting commit must contain no change of behaviour, so a reviewer can skip it.

## Before every commit

```powershell
git status
git diff --stat
pnpm check
```

Read the list of staged files. If a file does not belong to this commit's purpose, unstage it with `git restore --staged <file>`.

## Branches and pull requests

Nobody pushes directly to `main`. Every change goes through a pull request.

1. Create one branch per Jira task, named `type/UDA-nn-short-name` (for example `feat/UDA-55-epub-upload`).
2. Commit on that branch, following the rules above.
3. Push the branch and open a pull request.
4. Read your own changes once more (`gh pr diff`).
5. Merge only when CI is green, always with **rebase**, so that `main` keeps every commit and gets no extra one.
6. Delete the branch after the merge.

With the GitHub command-line tool (`gh`):

```powershell
git switch -c type/UDA-nn-short-name
# work, pnpm check, commit
git push -u origin type/UDA-nn-short-name
gh pr create --fill
gh pr checks --watch
gh pr diff
gh pr merge --rebase --delete-branch
```

The last command also deletes the local branch, switches back to `main` and pulls it.

## Fixing a mistake before pushing

- Undo the last commit and keep the changes: `git reset --soft HEAD~1`
- Stage only some parts of a file: `git add -p` (answer `y` or `n` for each block, `s` to split it)
- Rename or move a file and keep its history readable: `git mv <old> <new>`
- See what the next commit will contain: `git diff --staged`

Never rewrite commits that are already pushed.
