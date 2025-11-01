/* eslint-disable no-console */
const path = require("path");
const fs = require("fs");
const mongoose = require("mongoose");
require("dotenv").config();

const Product = require("../models/Product");

const IMAGE_EXTS = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif"]);
const uploadsDir = path.join(__dirname, "..", "uploads");

// simple arg parsing
const args = process.argv.slice(2);
const DO_COMMIT = args.includes("--commit");
const MAX_PER_PRODUCT = parseInt((args.find(a => a.startsWith("--max=")) || "").split("=")[1] || "10", 10);

// slugify "iPhone 9" -> "iphone-9"
function slugify(str) {
  return (str || "")
    .toString()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase();
}

function getFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => IMAGE_EXTS.has(path.extname(f).toLowerCase()));
}

// Build indexes for quick matching
function buildImageIndex(files) {
  const bySlug = new Map();
  for (const f of files) {
    const base = path.basename(f, path.extname(f));
    const s = slugify(base);
    if (!bySlug.has(s)) bySlug.set(s, []);
    bySlug.get(s).push(f);
  }
  return { bySlug };
}

// Optional explicit mapping: uploads/image-map.json
// {
//   "65a7e45902e12c44f599444e": ["iphone9.jpg", "iphone9-2.jpg"],
//   "65a7e45902e12c44f5994450": ["samsung universe 9.jpg"]
// }
function readOverrides() {
  const p = path.join(uploadsDir, "image-map.json");
  if (fs.existsSync(p)) {
    try {
      const raw = fs.readFileSync(p, "utf8");
      const json = JSON.parse(raw);
      return json || {};
    } catch (e) {
      console.warn("image-map.json parse error:", e.message);
    }
  }
  return {};
}

async function main() {
  const mongoUri =
    process.env.MONGODB_URI ||
    process.env.MONGO_URI ||
    process.env.MONGODB_URL ||
    "mongodb://127.0.0.1:27017/mern-shop";
  await mongoose.connect(mongoUri);

  const files = getFiles(uploadsDir);
  const { bySlug } = buildImageIndex(files);
  const overrides = readOverrides();

  const products = await Product.find({ isDeleted: { $ne: true } });

  let updated = 0;
  let skipped = 0;
  let unmatched = 0;

  for (const p of products) {
    // Skip if thumbnail already absolute URL
    if (p.thumbnail && /^https?:\/\//i.test(p.thumbnail)) {
      skipped++;
      continue;
    }

    // If override provided for this id, use it
    let chosen = overrides[p._id?.toString()];
    if (!chosen) {
      const s = slugify(p.title);
      const exact = bySlug.get(s) || [];
      if (exact.length) {
        chosen = exact.slice(0, MAX_PER_PRODUCT);
      } else {
        // Fallback: try contains search using tokens
        const tokens = s.split("-").filter(Boolean);
        const matches = [];
        for (const [slug, list] of bySlug.entries()) {
          if (tokens.every((t) => slug.includes(t))) {
            matches.push(...list);
          }
        }
        if (matches.length) {
          chosen = Array.from(new Set(matches)).slice(0, MAX_PER_PRODUCT);
        }
      }
    }

    if (!chosen || chosen.length === 0) {
      console.log(`[NO MATCH] ${p.title} (${p._id})`);
      unmatched++;
      continue;
    }

    const thumbnail = chosen[0];
    const images = chosen;

    if (DO_COMMIT) {
      p.thumbnail = thumbnail;
      p.images = images;
      await p.save();
    }

    console.log(
      `${DO_COMMIT ? "[UPDATED]" : "[DRY-RUN]"} ${p.title} -> thumbnail: ${thumbnail} | images: ${images.length}`
    );
    updated++;
  }

  console.log(
    `\nDone. ${DO_COMMIT ? "Saved" : "Dry run only."} Updated: ${updated}, Skipped(abs URLs): ${skipped}, Unmatched: ${unmatched}`
  );
  await mongoose.disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
