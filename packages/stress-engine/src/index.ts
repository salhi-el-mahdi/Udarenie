export { annotateWord } from "./stress/annotate-word";
export { annotateText } from "./stress/annotate-text";
export { createBinaryDictionary } from "./dictionary/binary-dictionary";
export { loadMainDictionary } from "./dictionary/load-main-dictionary";
export { annotateTextWithReport } from "./stress/annotate-with-report";
export { loadCombinedDictionary } from "./dictionary/load-combined-dictionary";
export { createFallbackDictionary } from "./dictionary/fallback-dictionary";

export type { StressDictionary } from "./dictionary/binary-dictionary";
export type {
  UnknownWordCount,
  AnnotationReport,
} from "./stress/annotate-with-report";
