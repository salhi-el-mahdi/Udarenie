import type { StressDictionary } from "./binary-dictionary";
import { createFallbackDictionary } from "./fallback-dictionary";
import { loadMainDictionary } from "./load-main-dictionary";
import { loadStressTsv } from "./load-stress-tsv";

export interface DictionaryFiles {
  mainFile?: string;
  overlayFile?: string;
}

// Loads the main dictionary and, if a path is given, the overlay.
// The main dictionary wins; the overlay only fills its gaps.
export async function loadCombinedDictionary(
  files: DictionaryFiles = {},
): Promise<StressDictionary> {
  const mainDictionary = await loadMainDictionary(files.mainFile);

  if (files.overlayFile === undefined) {
    return mainDictionary;
  }

  const overlay = await loadStressTsv(files.overlayFile);

  return createFallbackDictionary(mainDictionary, overlay);
}
