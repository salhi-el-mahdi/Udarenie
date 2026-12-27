import { readFile } from "node:fs/promises";
import { createBinaryDictionary } from "./binary-dictionary";
import type { StressDictionary } from "./binary-dictionary";

export async function loadMainDictionary(
  filePath: string,
): Promise<StressDictionary> {
  let bytes: Buffer;

  try {
    bytes = await readFile(filePath);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      throw new Error(`Dictionary file not found: ${filePath}`, {
        cause: error,
      });
    }
    throw error;
  }

  return createBinaryDictionary(bytes);
}
