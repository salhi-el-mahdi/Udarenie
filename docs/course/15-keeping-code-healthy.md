# Chapter 15: Keeping code healthy: checks, CI and pull requests

## Why this matters

Everybody forgets to run a check sometimes. A healthy project doesn't depend on memory: small tools look for mistakes, one command runs them all, a server runs them again after each push, and a rule keeps broken code out of the main branch.

## 1. Four tools, four questions

| Tool                              | Question it answers                    | What it can't see                     |
| --------------------------------- | -------------------------------------- | ------------------------------------- |
| **Formatter** (Prettier)          | Does the code have the agreed layout?  | Whether the code is right             |
| **Linter** (ESLint)               | Does the code contain a risky pattern? | Whether the types fit together        |
| **Type checker** (`tsc --noEmit`) | Do all the parts fit together?         | Whether the result is what you wanted |
| **Tests** (Vitest)                | Does the code do what we expect?       | Whatever no test asks                 |

Each one catches mistakes that the others miss, so none of them replaces another.

**Tests don't check types.** Tools such as Vitest and tsx remove the types and run what is left. A whole test suite can be green while an object lacks a property that its interface requires.

## 2. Living with a linter

- **Read the warning before you fix it.** Each rule has a name (`curly`, `preserve-caught-error`) that you can look up.
- **A warning is a question, not an order.** Sometimes the code is right and only its intention is unclear. Then make the intention clearer.
- **Two tools must not fight.** A formatter and a linter can disagree about layout. A shared config such as `eslint-config-prettier` switches off the linter's layout rules.
- **Order matters** in an ESLint config: a later object overrides an earlier one.
- **Know who does what.** If a rule gives false alarms because its parser doesn't understand types, switch it off and let the type checker do that job.
- **Warnings don't fail a command.** `--max-warnings 0` makes them count.

## 3. Reading type errors

| Message                                       | Meaning                                         | Typical fix                    |
| --------------------------------------------- | ----------------------------------------------- | ------------------------------ |
| `Object is possibly 'undefined'`              | The value may be missing                        | Check it with an `if` first    |
| `Property 'x' is missing in type`             | The object doesn't keep the interface's promise | Add the property               |
| `'x' is declared but its value is never read` | Unused code, or a check you forgot to call      | Use it or delete it            |
| An unexpected `any`                           | Often an import that wasn't found               | Look at the import paths first |

Three ways to deal with "possibly undefined":

- `if (x === undefined) { ... }` is the normal answer: you decide what happens.
- `x?.y` is right when "nothing" is an acceptable result **at that point**. If it only pushes the doubt to the next line, it isn't a fix.
- `x!` means "I'm sure". Use it only when the line above proves it.

## 4. Errors: don't lose the original

```ts
try {
  text = await readFile(path, "utf8");
} catch (error) {
  throw new Error(`Could not read ${path}`, { cause: error });
}
```

- The new message helps the person. `cause` keeps the details for the developer.
- A `catch` that neither throws, returns nor logs **hides** the problem.
- Two steps that fail in different ways deserve two `try` blocks. With a single one, the `catch` has to guess which step failed.

## 5. One command, and a cache you can trust

In a monorepo, a task runner (Turborepo) runs a task in every package and **caches** the results: if nothing changed, it reuses the old answer.

The trap: package A uses package B. You change B, and A's own files stay the same. If the runner doesn't know about the link, it reuses A's old green result, although A may now be broken. Declare the link:

```json
"test": { "dependsOn": ["^test"] }
```

`^` means "the packages that this one depends on".

A cache is only useful if you know **what makes it out of date**. That question comes back with every cache you will ever use.

Group your checks into one script, ordered from the fastest to the slowest, so a simple mistake shows up quickly:

```json
"check": "pnpm format && pnpm check-types && pnpm lint && pnpm test"
```

## 6. Continuous integration (CI)

CI runs your checks on a clean computer after each push. It answers two questions that your own computer can't: "did I forget something?" and "does it work anywhere else than here?"

| Word         | Meaning                                                            |
| ------------ | ------------------------------------------------------------------ |
| **Workflow** | A file that says what to do (`.github/workflows/ci.yml` on GitHub) |
| **Event**    | What starts it, such as a push or a pull request                   |
| **Job**      | A group of steps that runs on one clean computer                   |
| **Step**     | One action. If it fails, the next ones don't run                   |

Good habits:

- **CI checks, it doesn't repair.** Use `format:check`, not `format`: a repair made on a temporary computer is lost.
- **Install exactly what the lockfile says** (`--frozen-lockfile`).
- **Give it only the permissions it needs.** To run checks, reading the code is enough.
- **Tests must not need files that aren't in git.** If they do, they work only on your computer.

**CD** (continuous deployment) is the next step: it puts the new version online automatically. It needs CI first, because you only want to publish code that passed its checks.

## 7. Branches and pull requests

- A **branch** is a separate line of commits. What happens there doesn't touch `main`.
- A **pull request** proposes to bring a branch into `main`. It is the place to see the CI result and to read your own changes once more.
- "**Able to merge**" only means that there is no conflict. It says nothing about quality.
- A failing check is only an alarm until a rule makes it **required**. Then it's a lock.

| Kind of merge | What `main` receives               | Suits                          |
| ------------- | ---------------------------------- | ------------------------------ |
| Merge commit  | Your commits plus one extra commit | Keeping a trace of every merge |
| Squash        | A single commit with everything    | Branches with messy commits    |
| Rebase        | Your commits, one after the other  | Small, clean commits           |

The routine with GitHub's command-line tool:

```powershell
git switch -c feat/ABC-12-short-name
# work, commit
git push -u origin feat/ABC-12-short-name
gh pr create --fill
gh pr checks --watch
gh pr merge --rebase --delete-branch
```

Automate the mechanical steps, and keep the decision to merge for yourself.

## 8. Names and duplication

- **Name a function after what the caller gets**, not after how it works today. The "how" changes, and then the name lies.
- **The same rule written in two places can become two different rules.** Move it into one function, in the package that both places already use.
- **Several optional parameters?** Pass one object with named properties. `f({ overlayFile })` is readable, and `f(undefined, undefined, file)` is not.
- **Commit the working version first, then refactor.** You can always come back.
- **Export only what others need.** Everything you export is a promise that you have to keep.

## Common mistakes

- Trusting green tests to prove that the types are right.
- Accepting the editor's quick fix without knowing why it works.
- Switching off a rule because it's annoying, and not because it's wrong.
- Declaring no link between packages, and trusting a stale cache.
- Mixing formatting and logic in one commit, so nobody can review it.
- Leaving CI as an alarm that everyone learns to ignore.
- Accepting broad access for a tool without checking who made it.

## Practice

1. All tests are green, but `tsc` reports a missing property. How is that possible?
2. Why does CI run `format:check` and not `format`?
3. Package `web` uses package `core`. You change `core`, and the tests of `web` show `cache hit`. What is wrong?
4. A pull request says "able to merge", and its tests are red. Is it ready?
5. When is `value!` acceptable?

**Answers.** (1) The test runner removes the types and never checks them. (2) `format` would repair files on a temporary computer and hide the mistake; `format:check` reports it. (3) The runner doesn't know that `web` depends on `core` for this task; declare it with `"dependsOn": ["^test"]`. (4) No: there is no conflict, but the code is broken. (5) When the code just before it proves that the value exists, mostly in tests.

## Where it appeared in Udarenie

Prettier and ESLint with one shared config; `check-types` finding that three dictionaries had no `size` while all the tests passed; `{ cause: error }` in the loaders; the `^test` line in `turbo.json`; `pnpm check`; the CI workflow and the rule that protects `main`; `loadCombinedDictionary`, which replaced the same lines in the script and in the server.
