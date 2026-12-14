/**
 * Idempotent demo extras (Checkpoint 4+). FICTIONAL DATA. Safe to run repeatedly.
 * - one small sample PDF per marketplace resource, stored privately
 * - the TechVerse projection of the already-published TG Housing demo event
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  createLocalStorage,
  createR2Storage,
  newObjectKey,
  r2ConfigFromEnv,
} from "@techverse/platform-storage";
import type { Db } from "../src/index.ts";

const root =
  process.env.STORAGE_LOCAL_DIR ??
  path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../../.storage");

/** A minimal, valid one-page PDF with a line of text. */
function samplePdf(title: string): Uint8Array {
  const safe = title.replace(/[()\\]/g, "").slice(0, 70);
  const stream = `BT /F1 14 Tf 60 760 Td (TechVerse sample resource - fictional demo data) Tj 0 -24 Td /F1 11 Tf (${safe}) Tj 0 -18 Td (For learning and reference only. Do not submit as your own work.) Tj ET`;
  const objs = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let out = "%PDF-1.4\n";
  const offsets: number[] = [];
  objs.forEach((o, i) => {
    offsets.push(out.length);
    out += `${i + 1} 0 obj\n${o}\nendobj\n`;
  });
  const xref = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}`;
  out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return new TextEncoder().encode(out);
}

export async function seedExtras(db: Db) {
  const r2 = r2ConfigFromEnv(process.env);
  const storage = r2 ? createR2Storage(r2) : createLocalStorage(root);
  const projects = await db.project.findMany({ where: { files: { none: {} } } });
  for (const p of projects) {
    const bytes = samplePdf(p.title);
    const key = newObjectKey("projects/files", ".pdf");
    await storage.put(key, bytes, "application/pdf");
    await db.projectFile.create({
      data: {
        projectId: p.id,
        fileName: `${p.slug.slice(0, 50)}-sample.pdf`,
        storageKey: key,
        contentType: "application/pdf",
        sizeBytes: BigInt(bytes.byteLength),
      },
    });
  }

  const published = await db.housingEvent.findMany({ where: { status: "PUBLISHED" } });
  for (const e of published) {
    await db.tvEvent.upsert({
      where: { sourceEventId: e.id },
      create: {
        slug: `${e.slug}-${e.id.slice(0, 6)}`,
        title: e.title,
        organizer: e.organizer,
        startsAt: e.startsAt,
        endsAt: e.endsAt,
        location: `${e.venue}, ${e.city}`,
        description: e.description,
        status: "PUBLISHED",
        sourceApp: "HOUSING",
        sourceEventId: e.id,
        highlightUntil: e.startsAt,
      },
      update: {},
    });
  }
  return { files: projects.length, events: published.length };
}
