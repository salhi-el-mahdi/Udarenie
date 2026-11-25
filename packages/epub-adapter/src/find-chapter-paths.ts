import { DOMParser } from "@xmldom/xmldom";
import { posix } from "node:path";

export function findChapterPaths(opfXml: string, opfPath: string): string[] {
    const doc = new DOMParser().parseFromString(opfXml, "text/xml");
    const spine = doc.getElementsByTagName("spine").item(0);

    if (spine === null) {
        throw new Error(
            "OPF package has no spine element",
        );
    }

    const manifest = new Map<
        string,
        { href: string; type: string }
    >();

    const itemElements = doc.getElementsByTagName("item");

    for (let i = 0; i < itemElements.length; i++) {
        const element = itemElements.item(i);

        if (element === null) {
            continue;
        }

        const id = element.getAttribute("id");
        const href = element.getAttribute("href");
        const type = element.getAttribute("media-type");

        if (id === null || href === null || type === null) {
            continue;
        }

        manifest.set(id, { href, type });
    }

    const result: string[] = [];

    const itemrefs = doc.getElementsByTagName("itemref");

    for (let i = 0; i < itemrefs.length; i++) {
        const idref = itemrefs.item(i)?.getAttribute("idref");

        if (idref === null || idref === undefined) {
            continue;
        }

        const item = manifest.get(idref);

        if (item === undefined) {
            throw new Error(`spine refers to the unknown manifest id "${idref}"`);
        }

        if (item.type !== "application/xhtml+xml") {
            continue;
        }

        result.push(posix.join(posix.dirname(opfPath), decodeURIComponent(item.href)));
    }

    return result;
}