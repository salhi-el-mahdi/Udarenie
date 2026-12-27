import JSZip from "jszip";
import { describe, it, expect, beforeEach } from "vitest";
import { annotateEpub } from "../annotate-epub";
import { buildEpub } from "./helpers/build-epub";
import { InvalidEpubError } from "../invalid-epub-error";

const chapter = (text: string) =>
  `<?xml version="1.0" encoding="UTF-8"?>\n<html xmlns="http://www.w3.org/1999/xhtml"><head><title>Т</title></head><body><p>${text}</p></body></html>`;

const cover = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4, 5]);

const files = {
  mimetype: "application/epub+zip",
  "META-INF/container.xml": `<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/metadata.opf" media-type="application/oebps-package+xml"/></rootfiles></container>`,
  "OEBPS/metadata.opf": `<?xml version="1.0"?><package xmlns="http://www.idpf.org/2007/opf" version="2.0"><manifest><item id="c1" href="one.html" media-type="application/xhtml+xml"/><item id="c2" href="two.html" media-type="application/xhtml+xml"/><item id="extra" href="extra.html" media-type="application/xhtml+xml"/><item id="cover" href="cover.jpg" media-type="image/jpeg"/></manifest><spine><itemref idref="c1"/><itemref idref="c2"/></spine></package>`,
  "OEBPS/one.html": chapter("Привет мир"),
  "OEBPS/two.html": chapter("Второй"),
  "OEBPS/extra.html": chapter("Не в spine"),
  "OEBPS/cover.jpg": cover,
};

describe("annotateEpub", () => {
  let epub: Buffer;
  let result: Buffer;
  let zip: JSZip;

  beforeEach(async () => {
    epub = await buildEpub(files);
    result = await annotateEpub(epub, (text) => text.toUpperCase());
    zip = await JSZip.loadAsync(result);
  });

  it("annotates the chapters listed in the spine", async () => {
    expect(await zip.file("OEBPS/one.html")?.async("string")).toContain(
      "ПРИВЕТ МИР",
    );
    expect(await zip.file("OEBPS/two.html")?.async("string")).toContain(
      "ВТОРОЙ",
    );
  });

  it("does not annotate chapters not listed in the spine", async () => {
    expect(await zip.file("OEBPS/extra.html")?.async("string")).toContain(
      "Не в spine",
    );
  });

  it("copies every other file unchanged", async () => {
    expect(await zip.file("OEBPS/cover.jpg")?.async("nodebuffer")).toEqual(
      cover,
    );
    expect(await zip.file("mimetype")?.async("string")).toBe(
      "application/epub+zip",
    );
  });

  it("keeps all entries in the original order", async () => {
    const original = await JSZip.loadAsync(epub);
    expect(Object.keys(zip.files)).toEqual(Object.keys(original.files));
  });

  it("writes mimetype first and stored", async () => {
    const nameLength = result.readUInt16LE(26);

    expect(result.subarray(30, 30 + nameLength).toString()).toBe("mimetype");
    expect(result.readUInt16LE(8)).toBe(0);
  });

  it("rejects a file that is not an EPUB", async () => {
    const notAnEpub = await buildEpub({
      mimetype: "application/epub+zip",
    });

    await expect(annotateEpub(notAnEpub, (text) => text)).rejects.toThrow(
      "META-INF/container.xml",
    );
  });

  it("rejects a file that is not a ZIP", async () => {
    const photo = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]);

    await expect(annotateEpub(photo, (text) => text)).rejects.toThrow(
      InvalidEpubError,
    );
  });

  it("rejects a book without a spine", async () => {
    const book = await buildEpub({
      ...files,
      "OEBPS/metadata.opf": "<package/>",
    });

    await expect(annotateEpub(book, (text) => text)).rejects.toThrow(
      InvalidEpubError,
    );
  });

  it("rejects a book with a broken chapter", async () => {
    const book = await buildEpub({
      ...files,
      "OEBPS/one.html": "<html><body><p>Привет</body></html>",
    });

    await expect(annotateEpub(book, (text) => text)).rejects.toThrow(
      InvalidEpubError,
    );
  });

  it("does not blame the book when the annotate function fails", async () => {
    const bug = new Error("bug in the engine");

    await expect(
      annotateEpub(epub, () => {
        throw bug;
      }),
    ).rejects.toBe(bug);
  });
});
