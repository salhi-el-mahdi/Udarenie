import { DOMParser, XMLSerializer } from "@xmldom/xmldom";
import { describe, it, expect } from "vitest";
import { annotateChapter } from "../annotate-chapter";

const chapter = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.1//EN" "http://www.w3.org/TR/xhtml11/DTD/xhtml11.dtd">
<html xmlns="http://www.w3.org/1999/xhtml"><head><title>Часть</title><style>p{}</style></head><body>
<p>Привет <em>мир</em>&#160;!</p>
<p><img src="a.jpg" alt="Обложка"/>Текст</p>
</body></html>`;

const chapterWithStyleAndScript =
    `<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml">
<body>
<style>p{}</style>
<script>var a = "Привет";</script>
<p>Текст</p>
</body>
</html>`;


function normalize(xhtml: string): string {
    const doc = new DOMParser().parseFromString(xhtml, "application/xhtml+xml");
    return new XMLSerializer().serializeToString(doc);
}

describe("annotateChapter", () => {

    it("returns its input", () => {
        expect(annotateChapter(chapter, (text) => text)).toBe(normalize(chapter))
    });

    it("visits only annotatable text nodes", () => {
        const received: string[] = [];

        annotateChapter(chapter, (text) => {
            received.push(text);
            return text;
        });

        expect(received).toEqual([
            "Привет ",
            "мир",
            "\u00a0!",
            "Текст",
        ]);
    });

    it("annotates only text nodes", () => {
        const result = annotateChapter(chapter, (text) => `[${text}]`);

        expect(result).toContain(
            "<p>[Привет ]<em>[мир]</em>[ !]</p>",
        );

        expect(result).toContain(
            '<img src="a.jpg" alt="Обложка"/>[Текст]',
        );
    });

    it("does not annotate head or style content", () => {
        const result = annotateChapter(
            chapter,
            (text) => `[${text}]`,
        );

        expect(result).toContain(
            "<title>Часть</title>",
        );

        expect(result).toContain(
            "<style>p{}</style>",
        );
    });

    it("preserves the XML declaration and DOCTYPE", () => {
        const result = annotateChapter(
            chapter,
            (text) => text,
        );

        expect(result).toMatch(/^<\?xml/);

        expect(result).toContain("<!DOCTYPE");
    });

    it("does not annotate comments", () => {
        const chapterWithComment =
            `${chapter}<!-- Привет -->`;

        const result = annotateChapter(
            chapterWithComment,
            (text) => `[${text}]`,
        );

        expect(result).toContain(
            "<!-- Привет -->",
        );
    });

    it("does not annotate script content", () => {
        const chapterWithScript =
            `<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml">
<body>
<script>const message = "Привет";</script>
<p>Текст</p>
</body>
</html>`;

        const result = annotateChapter(
            chapterWithScript,
            (text) => `[${text}]`,
        );

        expect(result).toContain(
            '<script>const message = "Привет";</script>',
        );

        expect(result).toContain(
            "<p>[Текст]</p>",
        );
    });

    it("does not annotate style or script content in the body", () => {
        const result = annotateChapter(
            chapterWithStyleAndScript,
            (text) => `[${text}]`,
        );

        expect(result).toContain(
            "<style>p{}</style>",
        );

        expect(result).toContain(
            '<script>var a = "Привет";</script>',
        );

        expect(result).toContain(
            "<p>[Текст]</p>",
        );
    });
});
