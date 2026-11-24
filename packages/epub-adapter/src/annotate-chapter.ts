import { DOMParser, XMLSerializer } from "@xmldom/xmldom";
import type { Node, Text, Element } from "@xmldom/xmldom";

const SKIPPED_ELEMENTS = new Set([
    "head",
    "style",
    "script",
]);

function walk(
    node: Node,
    annotate: (text: string) => string,
): void {
    for (
        let child = node.firstChild;
        child;
        child = child.nextSibling
    ) {
        if (child.nodeType === 3) {
            const textNode = child as Text;

            if (textNode.data.trim() !== "") {
                textNode.data = annotate(textNode.data);
            }
        }
        else if (child.nodeType === 1) {
            const element = child as Element;
            const name = element.localName ?? "";

            if (!SKIPPED_ELEMENTS.has(name)) {
                walk(child, annotate);
            }
        }
    }
}

export function annotateChapter(
    xhtml: string,
    annotate: (text: string) => string,
): string {
    const doc = new DOMParser().parseFromString(
        xhtml,
        "application/xhtml+xml",
    );

    walk(doc, annotate);

    return new XMLSerializer().serializeToString(doc);
}