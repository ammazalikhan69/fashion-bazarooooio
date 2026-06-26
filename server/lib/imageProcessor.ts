import path from "node:path";
import fs from "node:fs";
import { UPLOADS_DIR } from "./storage";

export interface ProcessedImages {
  url: string;
  thumbUrl: string;
  mediumUrl: string;
  filename: string;
  size: number;
}

export async function processImage(
  inputPath: string,
  folder: string,
  baseName: string
): Promise<ProcessedImages> {
  const sharp = (await import("sharp")).default;

  const outputDir = path.join(UPLOADS_DIR, folder);
  fs.mkdirSync(outputDir, { recursive: true });

  const largePath = path.join(outputDir, `${baseName}.webp`);
  const mediumPath = path.join(outputDir, `${baseName}-medium.webp`);
  const thumbPath = path.join(outputDir, `${baseName}-thumb.webp`);

  const [largeInfo] = await Promise.all([
    sharp(inputPath)
      .resize(1200, 1600, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82, effort: 4 })
      .toFile(largePath),
    sharp(inputPath)
      .resize(800, 1067, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 80, effort: 4 })
      .toFile(mediumPath),
    sharp(inputPath)
      .resize(400, 533, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 75, effort: 4 })
      .toFile(thumbPath),
  ]);

  if (fs.existsSync(inputPath) && inputPath !== largePath) {
    fs.unlinkSync(inputPath);
  }

  return {
    url: `/uploads/${folder}/${baseName}.webp`,
    thumbUrl: `/uploads/${folder}/${baseName}-thumb.webp`,
    mediumUrl: `/uploads/${folder}/${baseName}-medium.webp`,
    filename: `${baseName}.webp`,
    size: largeInfo.size,
  };
}

export function deleteImageFile(url: string): void {
  if (!url || !url.startsWith("/uploads/")) return;
  const base = url.replace("/uploads/", "");
  const basePath = path.join(UPLOADS_DIR, base);
  const ext = path.extname(basePath);
  const noExt = basePath.slice(0, -ext.length);

  for (const suffix of ["", "-medium", "-thumb"]) {
    const fp = `${noExt}${suffix}${ext}`;
    if (fs.existsSync(fp)) {
      try { fs.unlinkSync(fp); } catch { /* ignore */ }
    }
  }
}
