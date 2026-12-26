import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import request from "supertest";
import { loadCombinedDictionary } from "@udarenie/stress-engine";
import { createApp } from "../app";
import { createFileUnknownWordStore } from "../file-unknown-word-store";

let dir: string;

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "udarenie-"));
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

describe("POST /stress with the real engine and store", () => {
  it("annotates the text and saves the unknown words", async () => {
    // 1. Prepare: dictionaries, store, app
    const mainFile = join(dir, "main.tsv");
    const overlayFile = join(dir, "overlay.tsv");
    await writeFile(mainFile, "люблю\t4\nтебя\t3\n");
    await writeFile(overlayFile, "дунечка\t1\n");
    const dictionary = await loadCombinedDictionary({ mainFile, overlayFile });

    const wordsFile = join(dir, "unknown-words.jsonl");
    const store = createFileUnknownWordStore(
      wordsFile,
      () => new Date("2026-01-01T00:00:00.000Z"),
    );
    const app = createApp(dictionary, store);

    // 2. Act: send the request
    const response = await request(app)
      .post("/stress")
      .send({ text: "Я люблю тебя, Дунечка. Абракадабра." });

    // 3. Check: the answer, then the file
    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      annotatedText: "Я люблю\u0301 тебя\u0301, Ду\u0301нечка. Абракадабра.",
    });

    const content = await readFile(wordsFile, "utf8");
    expect(content).toBe(
      '{"at":"2026-01-01T00:00:00.000Z","words":[{"word":"абракадабра","count":1}]}\n',
    );
  });
});
