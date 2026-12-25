import { readFile } from "node:fs/promises";
import type { StressDictionary } from "./binary-dictionary";
import { parseStressTsv } from "./parse-stress-tsv";

export async function loadStressTsv(
  filePath: string,
): Promise<StressDictionary> {
  let text: string;

  // Step 1: read the file
  try {
    text = await readFile(filePath, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      throw new Error(`Stress file not found: ${filePath}`, { cause: error });
    }

    throw error;
  }

  // Step 2: parse the text
  try {
    return parseStressTsv(text);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);

    throw new Error(`Invalid stress file ${filePath}: ${reason}`, {
      cause: error,
    });
  }
}
