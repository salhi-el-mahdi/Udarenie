import { DOMParser } from "@xmldom/xmldom";
import type { Document } from "@xmldom/xmldom";
import { InvalidEpubError } from "./invalid-epub-error";

export function parseXml(xml: string, type: string): Document {
  try {
    return new DOMParser().parseFromString(xml, type);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);

    throw new InvalidEpubError(`Not a valid EPUB: broken XML (${reason})`, {
      cause: error,
    });
  }
}
