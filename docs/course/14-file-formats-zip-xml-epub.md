# Chapter 14: File formats: ZIP, XML and EPUB

## Why this matters

Real programs rarely work on plain text. They read documents, archives and books, change a small part, and write the file back. The skill is the same every time: **understand the format's structure, change only what you mean to change, and leave everything else exactly as it was.** This chapter uses three formats that stack on each other: ZIP (the container), XML/XHTML (the content), and EPUB (a book built from both).

## 1. Reading a format and writing it back

- A file is bytes. A **format** is an agreement about what those bytes mean.
- **Parsing** turns bytes or text into a structure your program can walk. **Serializing** turns the structure back into bytes or text.
- The safe recipe for modifying a document: **parse, change only the parts you mean to, serialize, and copy everything else untouched.** Do not rebuild a file from scratch if you only needed to change a sentence.

## 2. ZIP: a container of named entries

A ZIP file holds many files (called **entries**), usually compressed, plus a directory of where each one is.

| Idea           | What to know                                                                                                                                                                                                                    |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Entry names    | Always use **forward slashes**: `OEBPS/title.html`. On Windows, `path.join` produces backslashes, so for names inside a ZIP (and URLs) use `path.posix.join` and `posix.dirname`. A path inside a ZIP is not a file-system path |
| Compression    | Per entry: **STORE** (none) or **DEFLATE** (the common one). Images are already compressed, so deflating them gains little                                                                                                      |
| Order          | Entries have an order. Some formats depend on it                                                                                                                                                                                |
| Folders        | A folder can be its own entry (`META-INF/`). Libraries often recreate them from file paths                                                                                                                                      |
| Dates          | Each entry carries a timestamp. Preserve it to keep a rewritten archive reproducible                                                                                                                                            |
| Binary or text | Read **bytes** for anything you do not edit (images), and decode to text only for what you edit. Reading an image as text and writing it back corrupts it                                                                       |

Each entry starts with a small **header**. Useful fact for tests: in the first header, bytes 8–9 hold the compression method (`0` means stored), bytes 26–27 hold the length of the entry's name, and the name starts at byte 30. Reading those lets a test prove that the first entry is stored.

The library used here (JSZip) works in memory: `JSZip.loadAsync(bytes)` opens an archive, `zip.files` lists entries, `entry.async("string")` or `entry.async("nodebuffer")` reads one, `out.file(name, data, options)` adds one to a new archive, and `generateAsync({ type: "nodebuffer" })` produces the bytes. A book of a few megabytes in memory is fine.

## 3. XML and XHTML

XML is text with structure: **elements** (tags) that can contain other elements and **text**, and **attributes** on elements.

```xml
<p class="body">Привет <em>мир</em>&#160;!</p>
```

**The tree.** After parsing, a document is a tree of **nodes**:

```text
p  (element, with the attribute class)
├── "Привет "   (text node)
├── em          (element)
│   └── "мир"   (text node)
└── "\u00a0!"   (text node)
```

| Node type | Number | Notes                                           |
| --------- | ------ | ----------------------------------------------- |
| Element   | 1      | Has a name and children                         |
| Text      | 3      | The actual text. Where the words of a book live |
| Comment   | 8      | Not text to change                              |
| Document  | 9      | The root                                        |

Walking a tree: a node has a `firstChild`, each child has a `nextSibling`, and you recurse into elements.

```ts
for (let child = node.firstChild; child; child = child.nextSibling) {
  /* ... */
}
```

**XHTML** is HTML written as strict XML: every tag closed, attribute values quoted, names case-sensitive, so a real XML parser can read it. Details you meet in real files:

- An **XML declaration** (`<?xml version="1.0" encoding="UTF-8"?>`) and a **DOCTYPE** at the top. Both must survive a rewrite.
- **Entities.** `&#160;` is a _numeric_ entity for the non-breaking space; `&nbsp;` is a _named_ one. After parsing, both become the single character U+00A0. When you write the file back, it may appear as the raw character instead of the entity. Both display the same, but the file is no longer **byte-identical**. Tests should compare parsed content, not bytes.
- **Namespaces** (`xmlns="http://www.w3.org/1999/xhtml"`) say which vocabulary the tags belong to.
- **Self-closing tags** (`<br/>`, `<img ... />`) are normal.
- Elements whose text is not prose: `<head>` (with `<title>`), `<style>`, `<script>`. A text walker must skip them.

Rules for changing text in a document:

- Change **text nodes only**. Never regex over the raw file: a Cyrillic word inside `alt="..."` or inside a tag name would be mistaken for text.
- Skip whitespace-only text nodes (line breaks between tags).
- **Limits to know:** a word split by a tag (`<b>Ра</b>скольников`) arrives in two pieces, and a sentence broken by `<em>` is seen in pieces, so anything that needs the whole sentence loses context.
- When changed text contains `<` or `&`, the serializer escapes it, so it cannot create tags by accident.

## 4. EPUB: a book is a ZIP of XHTML

An EPUB is a ZIP with a fixed structure:

```text
mimetype                    "application/epub+zip": must be the FIRST entry, stored uncompressed
META-INF/container.xml      points to the package file (the OPF)
OEBPS/metadata.opf          the package file
OEBPS/*.html                the chapters (XHTML, whatever the extension says)
OEBPS/toc.ncx, style.css, cover.jpg ...
```

The **package file (OPF)** has three parts:

| Part         | What it is                                                                        |
| ------------ | --------------------------------------------------------------------------------- |
| **metadata** | Title, author, language                                                           |
| **manifest** | A list of every file in the book, each with an `id`, an `href` and a `media-type` |
| **spine**    | The **reading order**: a list of manifest ids                                     |

How to find the chapters: read `container.xml` to find the OPF; read the manifest into a map from id to file; walk the spine in order; keep the items whose media type is `application/xhtml+xml`.

Details that matter:

- **Trust the media type, not the file extension.** A chapter can be named `.html` and still be XHTML.
- `href` values are **relative to the OPF's folder**, and may be **percent-encoded** (`my%20chapter.html` means the file `my chapter.html`). Decode them and join them with the OPF's folder using `posix` paths.
- The **spine order wins**, not the manifest order.
- Files can exist in the manifest and not in the spine. Leave them alone.
- **DRM-protected books cannot be processed.** Only work with books you have the right to use (public-domain editions are the usual test material).

## 5. Writing the file back

- `mimetype` first, stored without compression, or some readers reject the book.
- Every entry you did not change is copied **as bytes**, in its original order, with its original date.
- Only the chapters are rewritten.
- Known and acceptable difference: entities become raw characters.
- Check the final result in **real readers** (a desktop reader such as Calibre or Thorium Reader, and ideally an e-reader). Fonts can draw combining marks badly, and only a real reader shows it.

## 6. Testing code that handles formats

- **Build tiny fixtures in memory** (a helper that creates a small ZIP from a map of file names to contents) instead of committing real files. Tests stay fast and need no real book.
- Test the **round trip** with a function that changes nothing: the output must equal the parsed-and-serialized input.
- Test that **only the intended parts changed**: use an annotator that makes changes easy to see (upper-casing, or wrapping text in brackets), then check what changed and what did not.
- Test the **structure rules** (first entry, compression method, entry order) and the **error cases** (not an EPUB, unknown ids, no spine).
- Remember that fixtures prove the logic and only a **real file** proves the assumptions. Run the tool on a real book, count and look, and keep real books out of version control (large, binary, and possibly under copyright).

## 7. Reports from a real run

Running a tool on real data is also a measurement. A script that annotates a book can count what it could not handle (unknown words) and write the report to a **file** (consoles cannot always display the text). The counts show how well the data covers real text, and the list shows what to fix first.

## Common mistakes

- Using file-system paths (backslashes on Windows) for names inside a ZIP.
- Editing a file's raw text with regular expressions instead of its text nodes.
- Reading an image as text, or decoding and re-encoding binary files.
- Writing `mimetype` anywhere but first, or compressing it.
- Trusting extensions instead of media types, or the manifest order instead of the spine.
- Expecting byte-identical files after a parse and serialize.
- Forgetting percent-encoding in `href` values.
- Committing real books to the repository.

## Practice

1. Why is `posix.join("OEBPS", "title.html")` safer than `join("OEBPS", "title.html")` for a ZIP entry name?
2. In `<p>A <b>B</b> C</p>`, how many text nodes are there, and what are they?
3. What are the three parts of an OPF file, and which one decides the reading order?
4. Why must `mimetype` be first and stored?
5. A test annotates a chapter with `(text) => text` and the output differs from the input file in one place (`&#160;` became a character). Is that a bug?

**Answers.** (1) On Windows `join` gives a backslash, but ZIP names use forward slashes, so lookups fail. (2) Three: `"A "`, `"B"` and `" C"`. (3) Metadata, manifest and spine; the spine. (4) Readers use it to recognize the file as an EPUB, and the format requires it to be readable without decompression. (5) No: the two spellings are the same character, and the test should compare parsed content, not bytes.

## Where it appeared in Udarenie

The `annotateChapter` text-node walker, `findOpfPath` and `findChapterPaths`, `annotateEpub` writing the new archive with `mimetype` first, the test helper that builds a tiny EPUB, the `posix` paths, the percent-decoding test, the script that annotated a real novel and wrote an unknown-words report, and the rule to keep real books out of git.
