import type { StressDictionary } from "@udarenie/stress-engine";
import JSZip from "jszip";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../app";
import { buildBook } from "./helpers/build-book";
import { MAX_EPUB_BYTES } from "@udarenie/shared-types";
import { createFakeStore } from "./helpers/fake-store";

const EPUB_TYPE = "application/epub+zip";

const dictionary: StressDictionary = {
  size: 1,
  get: (word) => (word === "люблю" ? 4 : undefined),
};

describe("POST /epub", () => {
  it("returns the annotated book", async () => {
    const response = await request(createApp(dictionary))
      .post("/epub")
      .set("Content-Type", EPUB_TYPE)
      .send(await buildBook("Я люблю тебя."))
      .responseType("blob");

    expect(response.status).toBe(200);
    expect(response.headers["content-type"]).toBe(EPUB_TYPE);

    const zip = await JSZip.loadAsync(response.body);
    const chapter = await zip.file("one.html")?.async("string");

    expect(chapter).toContain("Я люблю\u0301 тебя.");
  });

  it("refuses a file that is not a book", async () => {
    const response = await request(createApp(dictionary))
      .post("/epub")
      .set("Content-Type", EPUB_TYPE)
      .send(Buffer.from("not a book"));

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("INVALID_EPUB");
  });

  it("refuses another type of file", async () => {
    const response = await request(createApp(dictionary))
      .post("/epub")
      .set("Content-Type", "image/jpeg")
      .send(Buffer.from("photo"));

    expect(response.status).toBe(415);
    expect(response.body.error.code).toBe("UNSUPPORTED_TYPE");
  });

  it("refuses a book that is too large", async () => {
    const response = await request(createApp(dictionary))
      .post("/epub")
      .set("Content-Type", EPUB_TYPE)
      .send(Buffer.alloc(MAX_EPUB_BYTES + 1));

    expect(response.status).toBe(413);
    expect(response.body.error.code).toBe("FILE_TOO_LARGE");
  });

  it("records an unknown word", async () => {
    const { store, calls } = createFakeStore();

    const response = await request(createApp(dictionary, store))
      .post("/epub")
      .set("Content-Type", EPUB_TYPE)
      .send(await buildBook("Я люблю тестирование."))
      .responseType("blob");

    expect(response.status).toBe(200);
    expect(calls).toEqual([[{ word: "тестирование", count: 1 }]]);
  });

  it("sends  one report for the whole book", async () => {
    const { store, calls } = createFakeStore();

    const response = await request(createApp(dictionary, store))
      .post("/epub")
      .set("Content-Type", EPUB_TYPE)
      .send(await buildBook("тестирование <em>тестирование</em>"))
      .responseType("blob");

    expect(response.status).toBe(200);
    expect(calls).toEqual([[{ word: "тестирование", count: 2 }]]);
  });
});
