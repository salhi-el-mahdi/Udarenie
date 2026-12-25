import { describe, it, expect } from "vitest";
import type { StressDictionary } from "../../dictionary/binary-dictionary";
import { createFallbackDictionary } from "../../dictionary/fallback-dictionary";

function fakeDictionary(entries: Record<string, number>): StressDictionary {
  const map = new Map(Object.entries(entries));
  return { size: map.size, get: (word) => map.get(word) };
}

describe("createFallbackDictionary", () => {
  it("uses the primary dictionary when it has the word", () => {
    const primary = fakeDictionary({ слово: 1 });
    const fallback = fakeDictionary({});

    const layered = createFallbackDictionary(primary, fallback);

    expect(layered.get("слово")).toBe(1);
  });

  it("uses the fallback dictionary when the primary does not have the word", () => {
    const primary = fakeDictionary({});
    const fallback = fakeDictionary({ слово: 1 });

    const layered = createFallbackDictionary(primary, fallback);

    expect(layered.get("слово")).toBe(1);
  });

  it("uses the primary dictionary when both dictionaries have the word with different indexes", () => {
    const primary = fakeDictionary({ слово: 1 });
    const fallback = fakeDictionary({ слово: 2 });

    const layered = createFallbackDictionary(primary, fallback);

    expect(layered.get("слово")).toBe(1);
  });

  it("returns undefined  when neither dictionary has the word", () => {
    const primary = fakeDictionary({});
    const fallback = fakeDictionary({});

    const layered = createFallbackDictionary(primary, fallback);

    expect(layered.get("слово")).toBe(undefined);
  });

  it("treats index 0 as a real answer", () => {
    const primary = fakeDictionary({ арбуз: 0 });
    const fallback = fakeDictionary({ арбуз: 2 });

    const layered = createFallbackDictionary(primary, fallback);

    expect(layered.get("арбуз")).toBe(0);
  });

  it("adds the sizes of both dictionaries", () => {
    const primary = fakeDictionary({ слово: 2, окно: 3 });
    const fallback = fakeDictionary({ дунечка: 3 });

    const dictionary = createFallbackDictionary(primary, fallback);

    expect(dictionary.size).toBe(3);
  });
});
