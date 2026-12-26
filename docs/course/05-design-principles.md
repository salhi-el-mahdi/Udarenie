# Chapter 05: Design principles

## Why this matters

Code that works today but cannot be tested, changed or trusted tomorrow is a liability. A few design habits make code easier to test, change and reason about. They are small, they apply to every language, and they are the difference between a script and a system.

## 1. Pure functions and side effects

A **pure function** returns the same output for the same input and does nothing else: no files, no network, no changing outside variables. Anything else is a **side effect**.

```ts
function isVowel(letter: string): boolean {
  // pure
  return "аеёиоуыэюя".includes(letter.toLowerCase());
}

async function save(text: string) {
  // has a side effect (writes a file)
  await writeFile("out.txt", text);
}
```

Pure functions are trivial to test (call them, check the result), safe to reuse, and easy to reason about. A good design pushes side effects to the **edges** of the program and keeps the core pure.

## 2. Separation of concerns

Give each piece **one job**, and put different jobs in different places. Signs you are doing it right: a function's name describes everything it does, and a change in one concern (say, a display rule) touches one small file.

Examples of useful separations:

- **Build time vs run time.** Do slow, careful work (downloading, validating, converting) once in a build step, so that the running program can be simple and fast.
- **Rules vs mechanics.** "Should we show this mark?" (a rule that may change, or become a user setting) is separate from "insert the mark" (mechanical).
- **Wiring vs logic.** The code that _creates and connects_ the parts (a server's startup file) is separate from the code that _does the work_.

## 3. Interfaces: depend on a shape, not on a thing

An **interface** describes what something can do without saying how:

```ts
interface StressDictionary {
  get(word: string): number | undefined;
  readonly size: number;
}
```

Any object with that shape qualifies: a hash table, a binary search over a file, a database, a test stub. Code written against the interface works with all of them.

## 4. Dependency injection

A **dependency** is something a function needs to do its job. **Dependency injection** means the function _receives_ its dependencies (usually as parameters) instead of fetching or creating them itself.

```ts
// Hard-wired: knows where its dictionary comes from
import { dictionary } from "./load-dictionary";
function annotate(word: string) {
  return dictionary.get(word);
}

// Injected: knows only the interface
function annotate(word: string, dictionary: StressDictionary) {
  return dictionary.get(word);
}
```

The picture: a lamp wired into the wall can only use that wall; a lamp with a plug works with any socket.

What it buys you:

1. **Testability.** A test passes a tiny stub instead of loading a huge file.
2. **No hidden side effects on import.** Nothing is loaded just because a file was imported.
3. **Swappable parts.** Replace the implementation (a cache, a database) without touching the code that uses it.
4. **Wrappers.** A cache can be an object with the _same_ interface that wraps another one:

```ts
function withCache(inner: StressDictionary): StressDictionary {
  const memory = new Map<string, number | undefined>();
  return {
    size: inner.size,
    get(word) {
      if (!memory.has(word)) memory.set(word, inner.get(word));
      return memory.get(word);
    },
  };
}
```

The place where the real parts are created and connected is called the **composition root**: usually a program's startup file. Frameworks such as NestJS automate this wiring with a "DI container", but the idea is the same: parameters.

## 4a. Factories and closures: set up once, use many times

A **factory** is a function that builds an object and returns it:

```ts
function createGreeter(greeting: string) {
  return {
    greet: (name: string) => `${greeting}, ${name}!`,
  };
}

const polite = createGreeter("Good morning"); // moment 1: setup, once
polite.greet("Anna"); // moment 2: use
polite.greet("Boris"); // moment 2 again
```

"Why doesn't `createGreeter` receive the name?" Because there are **two moments**:

- The **outer** function runs once and receives what stays the same.
- The **inner** function runs many times and receives what changes.

`greet` still knows `greeting` after `createGreeter` has finished. This is a **closure**: a function remembers the variables that were around it when it was created.

To read such code, ask for each parameter: "does it change at every call, or never?"

## 4b. Combining objects behind one interface

Two objects that keep the same promise can be combined into a third one that keeps it too:

```ts
function createFallback(primary: Lookup, fallback: Lookup): Lookup {
  return {
    get: (key) => primary.get(key) ?? fallback.get(key),
  };
}
```

- The code that uses a `Lookup` doesn't change. It can't tell whether there is one object behind it or three.
- The result can be combined again: `createFallback(a, createFallback(b, c))`.
- **`??` or `||`?** `??` moves on only when there is **no** value (`undefined` or `null`). `||` also moves on for `0` and `""`, which can be perfectly good answers.

## 5. Validate at the boundary, then trust the inside

Data entering your program from outside (a file, a user, a network request) cannot be trusted, and TypeScript types cannot check it, because types vanish at runtime.

- Validate it **once, where it enters**, with checks that run at runtime.
- Inside, functions trust their inputs, without re-checking everywhere.
- Order checks from cheap and structural to detailed, so later checks can assume earlier ones passed.
- Even data you wrote yourself earlier (a generated file) crosses a boundary when it is read later: it might be old, damaged or made by an older version. A single cheap sanity check there is worth it.

**Fail fast, with a useful message.** When data is wrong, stopping with a clear error ("Invalid stress index 99 for 'молоко'; rebuild the dictionary") is far better than producing quietly wrong output. A build step should be strict. A user-facing server should reject bad requests with a clear `4xx` error and keep running.

**Valid is not the same as correct.** Validation catches a value that has the wrong form, such as a position that points at a consonant. It can't catch a value with the right form that is simply untrue, such as the wrong vowel. For that you need a reliable source and a person who checks. When you aren't sure, showing nothing is often better than showing something wrong.

## 6. Make decisions with evidence

- **Measure before optimizing.** A famous saying calls premature optimization the root of much evil. Optimizing something that is not the bottleneck wastes time and adds complexity.
- **Keep your options open cheaply.** A seam (an interface) in the right place turns a future switch (hash table to trie, file to database) into a small change instead of a rewrite.
- **Write down decisions and their reasons.** "We chose X because of Y, and we would revisit it if Z" saves future you from redoing the analysis.
- **YAGNI** ("you aren't gonna need it"): do not build features for hypothetical needs. Build what the current step needs, with a seam where the next need will probably appear.

## 7. Contract first

When two parts of a system must talk (an API and its clients), agree on the **contract** first: the exact shapes of requests and responses, the limits, and the errors. Writing the contract as shared types means the compiler flags both sides when it changes. Design contracts so they can **grow**: adding a field to an object does not break existing users, while changing a bare value into an object does.

## 8. Organizing files: folders and the direction of dependencies

When a package grows, group files **by concept**, not by file type. Folders such as `utils/` or `helpers/` become junk drawers; folders named for what they are about (`text/`, `dictionary/`, `stress/`) stay meaningful.

The more important rule is the **direction of dependencies**:

- Draw an arrow from each folder to the folders it imports from. The picture should flow **one way**, from the high-level code (the entry points that combine things) down to the low-level building blocks.
- Low-level folders (text handling, dictionary access, small rules) must not import from the high-level ones. Two folders that import from each other are a warning sign, even if no single file forms a loop.
- A **circular import** (A imports B, B imports A, directly or through other files) can leave a value undefined while the files load and produces confusing errors. Fix it by moving the shared piece down, or by putting the code that needs both on top of them in a new file.

Example of a one-way structure:

```text
stress/            (entry points: annotate-word, annotate-text, annotate-with-report)
   │ uses
   ├──▶ text/             (tokenizing, vowels)
   ├──▶ dictionary/       (lookup)
   └──▶ unknown-words/    (the rule for what counts)
```

Practical habits for reorganizing:

- Do it as **its own change**, with the tests green before and after and **no behavior change** (a pure refactoring).
- Use the editor's move tools, which update imports automatically. Then check files that the editor may not track (scripts outside the project's `include`).
- Keep the package's public entry (`index.ts`) stable: other packages import only from it, so internal moves do not affect them.
- Reorganize when the structure starts to hurt (roughly a dozen files in a folder, or clear clusters), not before, and not in the middle of a feature.

## Common mistakes

- Functions that quietly read global state or do I/O in the middle of logic.
- Re-validating the same thing in every function, or never validating at all.
- Swallowing errors and returning a default, so a corrupt input produces wrong output with no warning.
- Hard-wiring a concrete implementation where an interface would do.
- Optimizing by guess.

## Practice

1. Is a function that reads the current time pure? Why or why not?
2. Name two benefits of passing a dictionary into a function instead of importing a global.
3. Where should a program check that a JSON request body has a `text` string?
4. What does "composition root" mean?
5. Why is it better to return `{ result: "..." }` than a bare string from an API?

**Answers.** (1) No: the same call gives different results at different times (a hidden input). (2) Easier tests and swappable implementations (also no loading on import). (3) At the boundary, in the request handler, before the logic runs. (4) The one place where the real parts are created and connected. (5) You can add fields later without breaking existing clients.

## Where it appeared in Udarenie

`parseLine` (pure and strict), `shouldMarkStress` as a separate rules module, the injected `StressDictionary`, `loadDictionary` as the wiring point, the boundary check on stress indexes, `createApp(dictionary)` versus `server.ts`, and the shared API contract.
