import { describe, it, expect } from "vitest";
import { parseStressTsv } from "../../dictionary/parse-stress-tsv";

describe("parseStressTsv", () => {
  it("finds a word from a valid line", () => {
    const dictionary = parseStressTsv("слово\t2");

    expect(dictionary.get("слово")).toBe(2);
  });

  it("reads several lines", () => {
    const dictionary = parseStressTsv("слово\t2\nдунечка\t3");

    expect(dictionary.get("слово")).toBe(2);
    expect(dictionary.get("дунечка")).toBe(3);
  });

  it("ignores blank lines and comments", () => {
    const text = "# names from the book\n\nслово\t2\n";

    const dictionary = parseStressTsv(text);

    expect(dictionary.get("слово")).toBe(2);
  });

  it("accepts Windows line endings", () => {
    const text = "# names\r\n\r\nслово\t2\r\nдунечка\t3\r\n";

    const dictionary = parseStressTsv(text);

    expect(dictionary.get("слово")).toBe(2);
    expect(dictionary.get("дунечка")).toBe(3);
  });

  it("names the line of a line with no tab", () => {
    expect(() => parseStressTsv("слово\t2\nдунечка 3")).toThrow(/line 2/);
  });

  it("rejects a missing index", () => {
    expect(() => parseStressTsv("слово\t2\nдунечка\t")).toThrow(/line 2/i);
  });

  it("rejects a non numeric index", () => {
    expect(() => parseStressTsv("слово\tabc\nслово\t4")).toThrow(
      /numeric on line 1/i,
    );
  });

  it("rejects a decimal index", () => {
    expect(() => parseStressTsv("слово\t2\nдунечка\t3.5")).toThrow(
      /whole number on line 2/i,
    );
  });

  it("rejects a negative index", () => {
    expect(() => parseStressTsv("слово\t2\nдунечка\t-1")).toThrow(
      /negative on line 2/i,
    );
  });

  it("rejects an index beyond the word length", () => {
    expect(() => parseStressTsv("слово\t5")).toThrow(/out of range on line 1/i);
  });

  it("rejects an index that points to a consonant", () => {
    expect(() => parseStressTsv("слово\t1")).toThrow(/consonant on line 1/i);
  });

  it("converts words to lowercase", () => {
    const dictionary = parseStressTsv("СЛОВО\t2");

    expect(dictionary.get("слово")).toBe(2);
  });

  it("rejects duplicate words", () => {
    expect(() => parseStressTsv("слово\t2\nслово\t4")).toThrow(
      /duplicate word on line 2/i,
    );
  });

  it("counts the words, not the lines", () => {
    const dictionary = parseStressTsv("# names\n\nслово\t2\nдунечка\t3\n");

    expect(dictionary.size).toBe(2);
  });
});
