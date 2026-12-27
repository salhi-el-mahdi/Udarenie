import { DOMParser } from "@xmldom/xmldom";
import { InvalidEpubError } from "./invalid-epub-error";

export function findOpfPath(containerXml: string): string {
  const doc = new DOMParser().parseFromString(containerXml, "text/xml");
  const rootfile = doc.getElementsByTagName("rootfile").item(0);

  if (rootfile === null) {
    throw new InvalidEpubError("container.xml has no rootfile element");
  }

  const path = rootfile.getAttribute("full-path");

  if (path === null || path === "") {
    throw new InvalidEpubError("rootfile has no full-path attribute");
  }

  return path;
}
