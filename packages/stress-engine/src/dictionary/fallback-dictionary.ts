import type { StressDictionary } from "./binary-dictionary";

// Looks the word up in `primary` first. Only when `primary` has no answer
// (undefined), asks `fallback`. The result behaves like one dictionary.

export function createFallbackDictionary(
  primary: StressDictionary,
  fallback: StressDictionary,
): StressDictionary {
  return {
    size: primary.size + fallback.size,
    get: (word) => primary.get(word) ?? fallback.get(word),
  };
}
