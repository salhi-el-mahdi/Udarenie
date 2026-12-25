import { fileURLToPath } from "node:url";

import {
  createFallbackDictionary,
  loadDictionary,
  loadStressTsv,
} from "@udarenie/stress-engine";
import { createApp } from "./app";
import { createFileUnknownWordStore } from "./file-unknown-word-store";

const PORT = Number(process.env.PORT ?? 4000);

const defaultPath = fileURLToPath(
  new URL("../data/unknown-words.jsonl", import.meta.url),
);

const unknownWordsFile = process.env.UNKNOWN_WORDS_FILE ?? defaultPath;

async function main() {
  const mainDictionary = await loadDictionary();
  const overlayFile = process.env.OVERLAY_FILE;

  let dictionary = mainDictionary;

  if (overlayFile !== undefined) {
    const overlay = await loadStressTsv(overlayFile);
    dictionary = createFallbackDictionary(mainDictionary, overlay);
  }

  const store = createFileUnknownWordStore(unknownWordsFile);

  const app = createApp(dictionary, store);

  app.listen(PORT, () => {
    console.log(
      `Udarenie API listening on http://localhost:${PORT} (${dictionary.size} dictionary entries)`,
    );
  });
}

main();
