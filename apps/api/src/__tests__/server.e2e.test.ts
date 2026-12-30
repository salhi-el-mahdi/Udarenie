import { type ChildProcess, spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { buildBook } from "./helpers/build-book";
import JSZip from "jszip";

const PORT = "4123";
const url = `http://localhost:${PORT}`;
const EPUB_TYPE = "application/epub+zip";

let dir: string;
let server: ChildProcess;

beforeAll(async () => {
  // 1. The two small dictionaries
  dir = await mkdtemp(join(tmpdir(), "udarenie-"));
  const mainFile = join(dir, "main.tsv");
  const overlayFile = join(dir, "overlay.tsv");
  await writeFile(mainFile, "люблю\t4\nтебя\t3\n");
  await writeFile(overlayFile, "дунечка\t1\n");

  // 2. Start the real server, with its settings
  server = spawn(process.execPath, ["--import", "tsx", "src/server.ts"], {
    env: {
      ...process.env,
      PORT,
      DICTIONARY_FILE: mainFile,
      OVERLAY_FILE: overlayFile,
      UNKNOWN_WORDS_FILE: join(dir, "unknown-words.jsonl"),
    },
    stdio: "inherit",
  });

  // 3. Wait until it answers
  await vi.waitFor(() => fetch(`${url}/health`), {
    timeout: 10_000,
    interval: 100,
  });
}, 15_000);

afterAll(async () => {
  // Stop the server, unless it has already stopped by itself
  if (server.exitCode === null) {
    const stopped = once(server, "exit");
    server.kill();
    await stopped;
  }

  await rm(dir, { recursive: true, force: true });
});

describe("the running server", () => {
  it("starts with the dictionaries from its settings", async () => {
    const response = await fetch(`${url}/health`);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      status: "ok",
      dictionaryEntries: 3,
    });
  });

  it("annotates a text sent over HTTP", async () => {
    const response = await fetch(`${url}/stress`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: "Я люблю тебя, Дунечка." }),
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      annotatedText: "Я люблю\u0301 тебя\u0301, Ду\u0301нечка.",
    });
  });

  it("annotates an EPUB sent over HTTP", async () => {
    const book = await buildBook("Я люблю тебя, Дунечка.");

    const response = await fetch(`${url}/epub`, {
      method: "POST",
      headers: { "Content-Type": EPUB_TYPE },
      body: new Uint8Array(book),
    });

    const bytes = await response.arrayBuffer();

    expect(response.status).toBe(200);

    const zip = await JSZip.loadAsync(bytes);
    const chapter = await zip.file("one.html")?.async("string");

    expect(chapter).toContain("Я люблю\u0301 тебя\u0301, Ду\u0301нечка.");
  });
});
