export const MAX_TEXT_LENGTH = 100_000;
export const MAX_EPUB_BYTES = 20 * 1024 * 1024;

export interface StressRequest {
  text: string;
}

export interface StressResponse {
  annotatedText: string;
}

export interface HealthResponse {
  status: "ok";
  dictionaryEntries: number;
}

export type ApiErrorCode =
  | "INVALID_REQUEST"
  | "TEXT_TOO_LONG"
  | "NOT_FOUND"
  | "INTERNAL_ERROR"
  | "INVALID_EPUB"
  | "UNSUPPORTED_TYPE"
  | "FILE_TOO_LARGE";

export interface ApiError {
  error: {
    code: ApiErrorCode;
    message: string;
  };
}
