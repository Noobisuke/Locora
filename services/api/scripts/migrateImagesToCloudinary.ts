// One-off: copies product photos that are still hotlinked from another site (the seeded StockSnap photos)
// into your Cloudinary account and updates the database to point at the Cloudinary copies.
// Safe to re-run: images that are already on Cloudinary are skipped.
//   Usage (from services/api, with CLOUDINARY_* and DATABASE_URL in .env):  npm run images:migrate
import "dotenv/config";
import crypto from "crypto";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const cloud = process.env.CLOUDINARY_CLOUD_NAME;
const apiKey = process.env.CLOUDINARY_API_KEY;
const secret = process.env.CLOUDINARY_API_SECRET;
if (!cloud || !apiKey || !secret) { console.error("Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET in services/api/.env first."); process.exit(1); }

const sign = (p: Record<string, string>) =>
  crypto.createHash("sha1").update(Object.keys(p).sort().map((k) => `${k}=${p[k]}`).join("&") + secret).digest("hex");

// Cloudinary downloads the picture from the source URL itself, so nothing passes through this computer.
async function copyToCloudinary(sourceUrl: string): Promise<{ url: string; publicId: string }> {
  const timestamp = String(Math.floor(Date.now() / 1000));
  const folder = "locora/products";
  const form = new FormData();
  form.append("file", sourceUrl);
  form.append("api_key", apiKey!);
  form.append("timestamp", timestamp);
  form.append("folder", folder);
  form.append("signature", sign({ folder, timestamp }));
  const r = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, { method: "POST", body: form });
  if (!r.ok) throw new Error(`Cloudinary ${r.status}: ${(await r.text()).slice(0, 200)}`);
  const d = (await r.json()) as { secure_url: string; public_id: string };
  // Ask Cloudinary for a size-limited, quality-optimised version instead of the full original.
  return { url: d.secure_url.replace("/upload/", "/upload/c_limit,w_960,q_auto/"), publicId: d.public_id };
}

async function main() {
  const all = await prisma.productImage.findMany({ select: { id: true, url: true } });
  const todo = all.filter((i) => !i.url.includes("res.cloudinary.com"));
  console.log(`${all.length} images in the database, ${todo.length} still need copying.`);
  let done = 0, failed = 0;
  const queue = [...todo];
  const worker = async () => {
    for (let img = queue.shift(); img; img = queue.shift()) {
      try {
        const up = await copyToCloudinary(img.url);
        await prisma.productImage.update({ where: { id: img.id }, data: { url: up.url, publicId: up.publicId } });
        done++;
        console.log(`[${done + failed}/${todo.length}] ok  ${up.url}`);
      } catch (e) {
        failed++;
        console.error(`[${done + failed}/${todo.length}] FAILED ${img.url}: ${(e as Error).message}`);
      }
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
  console.log(`Finished: ${done} copied, ${failed} failed.`);
  await prisma.$disconnect();
  if (failed) process.exit(1);
}
main().catch(async (e) => { console.error(e); await prisma.$disconnect(); process.exit(1); });
