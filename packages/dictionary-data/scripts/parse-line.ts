const VOWELS = new Set(["а", "е", "ё", "и", "о", "у", "ы", "э", "ю", "я"]);

const WORD_SHAPE = /^[а-яё]+(?:-[а-яё]+)*$/u;

export function parseLine(line: string): { word: string; index: number } {
  const [word, position, ...rest] = line.split("\t");

  if (word === undefined || position === undefined || rest.length > 0) {
    throw new Error(`Malformed line: ${line}`);
  }

  if (!/^\d+$/.test(position)) {
    throw new Error(`Invalid position "${position}" in line: ${line}`);
  }

  if (!WORD_SHAPE.test(word)) {
    throw new Error(`Invalid word "${word}" in line: ${line}`);
  }

  const datasetPosition = Number(position);

  if (datasetPosition < 1 || datasetPosition > word.length) {
    throw new Error(
      `Out of bounds position ${datasetPosition} in line: ${line}`,
    );
  }

  const index = datasetPosition - 1;
  const letter = word[index];

  if (letter === undefined || !VOWELS.has(letter)) {
    throw new Error(
      `Position ${datasetPosition} does not point to a vowel in line: ${line}`,
    );
  }

  return {
    word,
    index,
  };
}
