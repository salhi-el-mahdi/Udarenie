import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import JSZip from "jszip";
import { annotateText, loadCombinedDictionary } from "@udarenie/stress-engine";
import { annotateEpub } from "../annotate-epub";
import { buildEpub } from "./helpers/build-epub";

const book = {
  mimetype: "application/epub+zip",
  "META-INF/container.xml": `<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="book.opf" media-type="application/oebps-package+xml"/></rootfiles></container>`,
  "book.opf": `<?xml version="1.0"?><package xmlns="http://www.idpf.org/2007/opf" version="2.0"><manifest><item id="c1" href="one.html" media-type="application/xhtml+xml"/></manifest><spine><itemref idref="c1"/></spine></package>`,
  "one.html": `<?xml version="1.0" encoding="UTF-8"?><html xmlns="http://www.w3.org/1999/xhtml"><head><title>Т</title></head><body><p>Привет, Дунечка! Он жил тут. Ёлка. Абракадабра.</p></body></html>`,
};

let dir: string;

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "udarenie-"));
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

describe("annotateEpub with the real engine", () => {
  it("annotates a book with the main dictionary and the overlay", async () => {
    // 1. Two small dictionaries. The main one must stay sorted.
    const mainFile = join(dir, "main.tsv");
    const overlayFile = join(dir, "overlay.tsv");
    await writeFile(mainFile, "жил\t1\nон\t0\nпривет\t4\nтут\t1\nёлка\t0\n");
    await writeFile(overlayFile, "дунечка\t1\n");
    const dictionary = await loadCombinedDictionary({ mainFile, overlayFile });

    // 2. Annotate the small book, like the script does.
    const unknownWords: string[] = [];
    const result = await annotateEpub(await buildEpub(book), (text) =>
      annotateText(text, dictionary, (word) => {
        unknownWords.push(word);
      }),
    );

    // 3. Read the chapter back.
    const zip = await JSZip.loadAsync(result);
    const chapter = await zip.file("one.html")?.async("string");

    expect(chapter).toContain(
      "Приве\u0301т, Ду\u0301нечка! Он жил тут. Ёлка. Абракадабра.",
    );
    expect(unknownWords).toEqual(["абракадабра"]);
  });
});
