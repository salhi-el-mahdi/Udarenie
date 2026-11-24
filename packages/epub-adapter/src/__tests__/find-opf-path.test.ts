import { describe, it, expect } from "vitest";
import { findOpfPath } from "../find-opf-path";

const container = `<?xml version="1.0"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
	<rootfiles>
		<rootfile full-path="OEBPS/metadata.opf" media-type="application/oebps-package+xml" />
	</rootfiles>
</container>`;

describe("findOpfPath", () => {
    it("finds the OPF path in a real container.xml", () => {
        expect(findOpfPath(container)).toBe("OEBPS/metadata.opf");
    });

    it("finds an OPF at the root of the zip", () => {
        const xml = container.replace("OEBPS/metadata.opf", "content.opf");
        expect(findOpfPath(xml)).toBe("content.opf");
    });

    it("throws when there is no rootfile element", () => {
        expect(() => findOpfPath("<container><rootfiles/></container>")).toThrow("rootfile element");
    });

    it("throws when rootfile has no full-path attribute", () => {
        expect(() => findOpfPath("<container><rootfiles><rootfile/></rootfiles></container>")).toThrow("full-path");
    });
});