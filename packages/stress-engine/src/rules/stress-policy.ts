import { countVowels } from "../text/vowels";

export function shouldMarkStress(word: string, index: number): boolean {
  if (word[index]?.toLowerCase() === "ё" || countVowels(word) === 2) {
    return false;
  }

  return true;
}
