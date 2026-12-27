// The file given by the user is not a valid EPUB.
// Any other error means that our own code failed.
export class InvalidEpubError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "InvalidEpubError";
  }
}
