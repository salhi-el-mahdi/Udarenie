# Overlay dictionary

## Problem

We ran the engine on a real book (a Russian edition of _Crime and Punishment_). The report listed 853 different unknown words, 1,875 occurrences in total. Two findings:

- **Gaps.** A few common words are missing from the main dictionary, for example `насчёт`, `почем` and `выгоднее`.
- **False positives.** Most of the unknown words with the highest counts are names and places (Свидригайлов, Лебезятников, Дунечка). A general dictionary will never contain them.

The rest of the list was rare words and typos in the book itself, such as lost hyphens.

## Decision

Add a second, small dictionary, the **overlay**, used as a fallback when the main dictionary does not contain a word.

The two dictionaries are **not merged at build time**. At run time, one wrapper with the same interface as the main dictionary asks the main dictionary first, and asks the overlay only if the main one has no answer. **The main dictionary always has priority.**

The overlay lives in `packages/dictionary-data/data/overlay.tsv`. The API and the EPUB script use it by default, and the `OVERLAY_FILE` setting chooses another file.

## Why

- **Licence.** The main data comes from `eugenysilin/russian-ukrainian-stress-data`, which is derived from Wiktionary (CC BY-SA 4.0; see `NOTICE.md`). ShareAlike may require that anything adapted from it and distributed stays under the same licence. A web app that keeps the dictionary on the server does not hand users a copy, but a mobile app or a browser extension ships the dictionary to them. Keeping our own entries in a separate file avoids mixing them into the ShareAlike data. This is not legal advice, so we revisit it before publishing an app.
- **Rebuilds.** The generated main file is overwritten at every rebuild. Hand-made entries need a place that a rebuild cannot touch.
- **No rebuild per word.** Adding a word to the overlay does not require rebuilding the large binary dictionary.
- **Trust.** The main data comes from a widely used source. The overlay is edited by people, so it carries a higher risk of mistakes. Keeping them separate keeps that difference visible, and the more reliable source wins.
- **The engine does not change.** The wrapper implements the same interface, so `annotateWord` cannot tell the difference.

## Not handled now

- **Corrections to wrong main entries.** We assume the main data is reliable enough, and we have found no errors so far. Because the main dictionary wins, the overlay cannot correct it. If we find a wrong entry, we deal with it then.
- **Case-sensitive lookup.** A name can look like a common word, and the engine lowercases words before lookup, so it could not tell them apart. In general we cannot assume that such a pair has a different stress, and a capital letter is an unreliable signal anyway, because any word starting a sentence is capitalized. We have no known case, so we postpone it.
- **An ignore list in the engine.** The engine does not need one. An unknown word is returned unmarked, so the text is not harmed. The only problem is that the same words keep appearing in reports, and that is solved in the store with an _ignored_ status.

## Later

- A store of reported words with a status: new, accepted (with its stress) or ignored.
- An admin view to filter reported words and approve entries.
- A conflict view listing words that exist in both dictionaries, so the admin can find redundant or disagreeing overlay entries after a main rebuild.

## Trade-offs

- Two data sources must be kept consistent. The conflict view is how we watch for that.
- The overlay can only fill holes, not override. That is deliberate (see above).
