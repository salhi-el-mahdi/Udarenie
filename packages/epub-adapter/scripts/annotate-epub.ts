import { parse, join } from "node:path";
import { readFile, writeFile } from "node:fs/promises";
import { annotateText, loadDictionary, } from "@udarenie/stress-engine";
import { annotateEpub } from "../src/annotate-epub";

async function writeNew(
    path: string,
    data: Buffer | string,
    force: boolean,
): Promise<void> {
    try {
        await writeFile(path, data, {
            flag: force ? "w" : "wx",
            encoding: "utf8",
        });
    } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "EEXIST") {
            throw new Error(
                `"${path}" already exists. Use --force to overwrite it.`,
            );
        }

        throw error;
    }
}

async function main() {
    const startedAt = Date.now();

    const args = process.argv.slice(2);
    const force = args.includes("--force");

    const [inputPath] = args.filter(
        (arg) => !arg.startsWith("--"),
    );

    if (inputPath === undefined) {
        throw new Error(
            "Usage: annotate <book.epub> [--force]",
        );
    }

    const { dir, name, ext } = parse(inputPath);

    if (ext.toLowerCase() !== ".epub") {
        throw new Error(
            "Input file must be an .epub file.",
        );
    }

    const outputPath = join(
        dir,
        `${name}-annotated${ext}`,
    );

    const reportPath = join(
        dir,
        `${name}-annotated.unknown-words.txt`,
    );

    const input = await readFile(inputPath);

    const dictionary = await loadDictionary();

    const counts = new Map<string, number>();

    const output = await annotateEpub(
        input,
        (text) =>
            annotateText(text, dictionary, (word) => {
                counts.set(
                    word,
                    (counts.get(word) ?? 0) + 1,
                );
            }),
    );

    await writeNew(outputPath, output, force);

    const sortedUnknownWords = [...counts.entries()].sort(
        (a, b) => {
            if (b[1] !== a[1]) {
                return b[1] - a[1];
            }

            return a[0].localeCompare(b[0]);
        },
    );

    const reportLines = sortedUnknownWords.map(
        ([word, count]) => `${count} ${word}`,
    );

    await writeNew(
        reportPath,
        reportLines.join("\n"),
        force,
    );

    const totalOccurrences = sortedUnknownWords.reduce(
        (sum, [, count]) => sum + count,
        0,
    );

    const elapsedSeconds =
        (Date.now() - startedAt) / 1000;

    console.log(`Input size: ${input.length} bytes`);
    console.log(`Output size: ${output.length} bytes`);
    console.log(`Time: ${elapsedSeconds} seconds`);
    console.log(
        `Different unknown words: ${counts.size}`,
    );
    console.log(
        `Total unknown word occurrences: ${totalOccurrences}`,
    );
    console.log(`Annotated EPUB: ${outputPath}`);
    console.log(`Unknown words report: ${reportPath}`);
}

main().catch((error) => {
    console.error(
        error instanceof Error
            ? error.message
            : error,
    );

    process.exit(1);
});