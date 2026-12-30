import express, { type Express } from "express";
import {
  annotateText,
  annotateTextWithReport,
  type StressDictionary,
} from "@udarenie/stress-engine";
import {
  type HealthResponse,
  MAX_EPUB_BYTES,
  type StressResponse,
} from "@udarenie/shared-types";
import { parseStressRequest } from "./validate";
import { errorHandler, notFoundHandler } from "./error-handlers";
import {
  type UnknownWordStore,
  noopUnknownWordStore,
} from "./unknown-word-store";
import { annotateEpub } from "@udarenie/epub-adapter";
import { HttpError } from "./http-error";

const EPUB_TYPE = "application/epub+zip";

export function createApp(
  dictionary: StressDictionary,
  store: UnknownWordStore = noopUnknownWordStore,
): Express {
  const app = express();
  app.use(express.json({ limit: "1mb" }));

  app.get("/health", (_req, res) => {
    const body: HealthResponse = {
      status: "ok",
      dictionaryEntries: dictionary.size,
    };
    res.json(body);
  });

  app.post("/stress", async (req, res) => {
    const { text } = parseStressRequest(req.body);

    const { annotatedText, unknownWords } = annotateTextWithReport(
      text,
      dictionary,
    );

    if (unknownWords.length > 0) {
      try {
        await store.record(unknownWords);
      } catch (error) {
        console.error("Could not record unknown words", error);
      }
    }
    const body: StressResponse = {
      annotatedText,
    };
    res.json(body);
  });

  app.post(
    "/epub",
    express.raw({ type: EPUB_TYPE, limit: MAX_EPUB_BYTES }),
    async (req, res) => {
      if (!Buffer.isBuffer(req.body)) {
        throw new HttpError(
          415,
          "UNSUPPORTED_TYPE",
          `Send the book as the request body, with Content-Type: ${EPUB_TYPE}.`,
        );
      }

      const counts = new Map<string, number>();

      const annotated = await annotateEpub(req.body, (text) =>
        annotateText(text, dictionary, (word) => {
          counts.set(word, (counts.get(word) ?? 0) + 1);
        }),
      );

      if (counts.size > 0) {
        try {
          const unknownWords = [...counts].map(([word, count]) => ({
            word,
            count,
          }));
          await store.record(unknownWords);
        } catch (error) {
          console.error("Could not record unknown words", error);
        }
      }

      res.type(EPUB_TYPE).send(annotated);
    },
  );

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
