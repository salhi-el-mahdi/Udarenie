import { describe, it, expect } from "vitest";
import { loadMainDictionary } from "../../dictionary/load-main-dictionary";

describe("loadMainDictionary", () => {
  it("explains how to fix a missing dictionary file", async () => {
    await expect(loadMainDictionary("no/such/file.tsv")).rejects.toThrow(
      "Dictionary file not found",
    );
  });
});
