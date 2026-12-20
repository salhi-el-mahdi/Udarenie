import JSZip from "jszip";

export async function buildEpub(
  files: Record<string, string | Buffer>,
): Promise<Buffer> {
  const zip = new JSZip();
  for (const [name, data] of Object.entries(files)) {
    zip.file(name, data, {
      compression: name === "mimetype" ? "STORE" : "DEFLATE",
    });
  }
  return zip.generateAsync({ type: "nodebuffer" });
}
