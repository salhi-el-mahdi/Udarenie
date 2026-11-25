import { describe, it, expect } from "vitest";
import { findChapterPaths } from "../find-chapter-paths";

const opf = `<?xml version="1.0"?>
<package xmlns="http://www.idpf.org/2007/opf" version="2.0">
	<manifest>
		<item id="part1_i" href="part1_chapter1.html" media-type="application/xhtml+xml" />
		<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml" />
		<item id="style" href="style.css" media-type="application/css" />
		<item id="book-cover" href="cover.jpg" media-type="image/jpeg" />
		<item id="titlepage" href="title.html" media-type="application/xhtml+xml" />
		<item id="copyright" href="copyright.html" media-type="application/xhtml+xml" />
		<item id="part1" href="part1.html" media-type="application/xhtml+xml" />
		<item id="spaced" href="my%20chapter.html" media-type="application/xhtml+xml" />
	</manifest>
	<spine toc="ncx">
		<itemref idref="titlepage"/>
		<itemref idref="copyright"/>
		<itemref idref="book-cover"/>
		<itemref idref="part1"/>
		<itemref idref="part1_i"/>
		<itemref idref="spaced"/>
	</spine>
</package>`;

describe("findChapterPaths", () => {
    it("returns chapter paths in spine order, skipping non-XHTML items", () => {
        const result = findChapterPaths(opf, "OEBPS/metadata.opf");

        expect(result).toEqual(["OEBPS/title.html", "OEBPS/copyright.html", "OEBPS/part1.html", "OEBPS/part1_chapter1.html", "OEBPS/my chapter.html"])
    })

    it("resolves chapter paths relative to the OPF at the ZIP root", () => {
        const result = findChapterPaths(opf, "content.opf");

        expect(result).toEqual(["title.html", "copyright.html", "part1.html", "part1_chapter1.html", "my chapter.html"])
    })

    it("throws when the spine references an id that is not present in the manifest", () => {
        const brokenOpf = opf.replace(
            'idref="part1_i"',
            'idref="ghost"',
        );

        expect(() =>
            findChapterPaths(
                brokenOpf,
                "OEBPS/metadata.opf",
            ),
        ).toThrow("ghost");
    });

    it("throws when the OPF has no spine", () => {
        expect(() =>
            findChapterPaths(
                "<package><manifest/></package>",
                "OEBPS/metadata.opf",
            ),
        ).toThrow("spine");
    });
});