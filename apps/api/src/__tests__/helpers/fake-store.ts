import { type UnknownWordCount } from "@udarenie/stress-engine";
import { type UnknownWordStore } from "../../unknown-word-store";

export function createFakeStore() {
  const calls: UnknownWordCount[][] = [];
  const store: UnknownWordStore = {
    async record(words) {
      calls.push(words);
    },
  };
  return { store, calls };
}
