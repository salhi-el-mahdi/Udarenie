import { DOMParser } from "@xmldom/xmldom";

export function findOpfPath(containerXml: string): string {
    const doc = new DOMParser().parseFromString(containerXml, "text/xml");
    const rootfile = doc.getElementsByTagName("rootfile").item(0);

    if (rootfile === null) {
        throw new Error("container.xml has no rootfile element");
    }

    const path = rootfile.getAttribute("full-path");

    if (path === null || path === "") {
        throw new Error("rootfile has no full-path attribute");
    }

    return path;
}