import JSZip from "jszip";
import { annotateChapter } from "./annotate-chapter";
import { findOpfPath } from "./find-opf-path";
import { findChapterPaths } from "./find-chapter-paths";
import { InvalidEpubError } from "./invalid-epub-error";

export async function annotateEpub(
  epub: Buffer,
  annotate: (text: string) => string,
): Promise<Buffer> {
  let zip: JSZip;

  try {
    zip = await JSZip.loadAsync(epub);
  } catch (error) {
    throw new InvalidEpubError("Not a valid EPUB: the file can't be opened", {
      cause: error,
    });
  }

  const readText = async (name: string): Promise<string> => {
    const file = zip.file(name);
    if (file === null) {
      throw new InvalidEpubError(`Not a valid EPUB: "${name}" is missing`);
    }
    return file.async("string");
  };

  const opfPath = findOpfPath(await readText("META-INF/container.xml"));
  const chapterPaths = new Set(
    findChapterPaths(await readText(opfPath), opfPath),
  );

  const out = new JSZip();

  for (const name of Object.keys(zip.files)) {
    const entry = zip.files[name];
    if (entry === undefined || entry.dir) {
      continue;
    }

    const options = {
      compression:
        name === "mimetype" ? ("STORE" as const) : ("DEFLATE" as const),
      date: entry.date,
    };

    if (chapterPaths.has(name)) {
      out.file(
        name,
        annotateChapter(await entry.async("string"), annotate),
        options,
      );
    } else {
      out.file(name, await entry.async("nodebuffer"), options);
    }
  }

  return out.generateAsync({ type: "nodebuffer" });
}
