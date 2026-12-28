import JSZip from "jszip";

// The smallest book that annotateEpub accepts: one chapter with one paragraph.
export async function buildBook(text: string): Promise<Buffer> {
  const zip = new JSZip();

  zip.file("mimetype", "application/epub+zip");
  zip.file(
    "META-INF/container.xml",
    `<container><rootfiles><rootfile full-path="book.opf"/></rootfiles></container>`,
  );
  zip.file(
    "book.opf",
    `<package><manifest><item id="c1" href="one.html" media-type="application/xhtml+xml"/></manifest><spine><itemref idref="c1"/></spine></package>`,
  );
  zip.file(
    "one.html",
    `<html xmlns="http://www.w3.org/1999/xhtml"><body><p>${text}</p></body></html>`,
  );

  return zip.generateAsync({ type: "nodebuffer" });
}
