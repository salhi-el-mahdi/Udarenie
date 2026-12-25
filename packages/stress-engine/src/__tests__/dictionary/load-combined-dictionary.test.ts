import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadCombinedDictionary } from "../../dictionary/load-combined-dictionary";

let dir: string;

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "udarenie-"));
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

describe("loadCombinedDictionary", () => {
  it("uses only the main dictionary when there is no overlay", async () => {
    const mainFile = join(dir, "main.tsv");
    await writeFile(mainFile, "слово\t2\n", "utf8");

    const dictionary = await loadCombinedDictionary({ mainFile });

    expect(dictionary.get("слово")).toBe(2);
    expect(dictionary.size).toBe(1);
  });

  it("finds words that exist in only one of the dictionaries", async () => {
    const mainFile = join(dir, "main.tsv");
    await writeFile(mainFile, "слово\t2\n", "utf8");

    const overlayFile = join(dir, "overlay.tsv");
    await writeFile(overlayFile, "дунечка\t1\n", "utf8");

    const dictionary = await loadCombinedDictionary({ mainFile, overlayFile });

    expect(dictionary.get("слово")).toBe(2);
    expect(dictionary.get("дунечка")).toBe(1);
    expect(dictionary.size).toBe(2);
  });

  it("gives priority to the main dictionary", async () => {
    const mainFile = join(dir, "main.tsv");
    await writeFile(mainFile, "слово\t2\n", "utf8");

    const overlayFile = join(dir, "overlay.tsv");
    await writeFile(overlayFile, "слово\t4\n", "utf8");

    const dictionary = await loadCombinedDictionary({ mainFile, overlayFile });

    expect(dictionary.get("слово")).toBe(2);
  });
});
