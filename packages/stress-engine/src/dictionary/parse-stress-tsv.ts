import type { StressDictionary } from "./binary-dictionary";
import { isVowel } from "../text/vowels";

const NUMBER_PATTERN = /^-?\d+(\.\d+)?$/;

function fail(message: string, lineNumber: number): never {
  throw new Error(`${message} on line ${lineNumber}`);
}

export function parseStressTsv(text: string): StressDictionary {
  const entries = new Map<string, number>();
  const lines = text.split(/\r?\n/);

  for (const [i, line] of lines.entries()) {
    const lineNumber = i + 1;

    if (line.trim() === "" || line.startsWith("#")) {
      continue;
    }

    const [rawWord, rawIndex, ...rest] = line.split("\t");

    if (rawWord === undefined || rawIndex === undefined || rest.length > 0) {
      fail("Expected a word and an index separated by one tab", lineNumber);
    }

    const word = rawWord.trim().toLowerCase();
    const indexText = rawIndex.trim();

    if (word === "") {
      fail("Missing word", lineNumber);
    }

    if (!NUMBER_PATTERN.test(indexText)) {
      fail("Index is not numeric", lineNumber);
    }

    const index = Number(indexText);

    if (!Number.isInteger(index)) {
      fail("Index must be a whole number", lineNumber);
    }

    if (index < 0) {
      fail("Index must not be negative", lineNumber);
    }

    const letter = word[index];

    if (letter === undefined) {
      fail("Index is out of range", lineNumber);
    }

    if (!isVowel(letter)) {
      fail("Index points to a consonant", lineNumber);
    }

    if (entries.has(word)) {
      fail("Duplicate word", lineNumber);
    }

    entries.set(word, index);
  }

  return { size: entries.size, get: (word) => entries.get(word) };
}
