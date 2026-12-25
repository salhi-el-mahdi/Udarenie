import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadStressTsv } from "../../dictionary/load-stress-tsv";

let dir: string;

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "udarenie-"));
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

describe("loadStressTsv", () => {
  it("loads the words from a file", async () => {
    const filePath = join(dir, "overlay.tsv");
    await writeFile(filePath, "слово\t2\n", "utf8");

    const dictionary = await loadStressTsv(filePath);

    expect(dictionary.get("слово")).toBe(2);
  });

  it("throws when the file does not exist", async () => {
    const filePath = join(dir, "missing.tsv");

    await expect(loadStressTsv(filePath)).rejects.toThrow(
      /not found.*missing\.tsv/i,
    );
  });

  it("names the file and the line when a line is wrong", async () => {
    const filePath = join(dir, "overlay.tsv");
    await writeFile(filePath, "слово\t2\nдунечка\tabc\n", "utf8");

    await expect(loadStressTsv(filePath)).rejects.toThrow(
      /overlay\.tsv.*line 2/i,
    );
  });
});
