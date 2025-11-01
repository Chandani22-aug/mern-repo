/* eslint-disable no-console */
const fs = require('fs');
const path = require('path');
const http = require('http');
const https = require('https');
const { URL } = require('url');
const mongoose = require('mongoose');
require('dotenv').config();

const Product = require('../models/Product');

const uploadsDir = path.join(__dirname, '..', 'uploads');
const MAX_DOWNLOADS_PER_PRODUCT = parseInt(process.env.IMG_MAX_PER_PRODUCT || '3', 10);

function isHttpUrl(str) {
  return typeof str === 'string' && /^https?:\/\//i.test(str);
}

function slugify(str) {
  return (str || '')
    .toString()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase();
}

function getExtFromUrl(u) {
  try {
    const p = new URL(u).pathname;
    const ext = path.extname(p).toLowerCase();
    if (ext) return ext;
  } catch (_) {}
  return '.jpg';
}

function ensureUploadsDir() {
  if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
}

function ensureUniqueFilename(baseName) {
  let candidate = baseName;
  let i = 1;
  while (fs.existsSync(path.join(uploadsDir, candidate))) {
    const parsed = path.parse(baseName);
    candidate = `${parsed.name}-${i}${parsed.ext}`;
    i += 1;
  }
  return candidate;
}

function downloadFile(fileUrl, destFilename) {
  const client = fileUrl.startsWith('https') ? https : http;
  const destPath = path.join(uploadsDir, destFilename);

  return new Promise((resolve, reject) => {
    const req = client.get(fileUrl, (res) => {
      if (res.statusCode && res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        // follow redirect
        return resolve(downloadFile(res.headers.location, destFilename));
      }
      if (res.statusCode !== 200) {
        return reject(new Error(`HTTP ${res.statusCode} for ${fileUrl}`));
      }
      const file = fs.createWriteStream(destPath);
      res.pipe(file);
      file.on('finish', () => file.close(() => resolve(destFilename)));
      file.on('error', (err) => reject(err));
    });
    req.on('error', (err) => reject(err));
    req.setTimeout(15000, () => {
      req.destroy(new Error('Timeout'));
    });
  });
}

async function run() {
  const mongoUri = process.env.MONGODB_URI || process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/mern-shop';
  await mongoose.connect(mongoUri);

  ensureUploadsDir();

  const products = await Product.find({ isDeleted: { $ne: true } }).lean(false);

  let downloadedFor = 0;
  let skipped = 0;
  let failures = 0;

  for (const p of products) {
    // If already has local filename and file exists, skip
    const hasLocalThumb = p.thumbnail && !isHttpUrl(p.thumbnail) && fs.existsSync(path.join(uploadsDir, p.thumbnail));
    if (hasLocalThumb) {
      skipped++;
      continue;
    }

    const candidates = [];
    if (Array.isArray(p.images)) {
      for (const img of p.images) if (isHttpUrl(img)) candidates.push(img);
    }
    if (isHttpUrl(p.thumbnail)) candidates.push(p.thumbnail);

    if (candidates.length === 0) {
      // nothing to download
      skipped++;
      continue;
    }

    const baseSlug = slugify(p.title) || `product-${p._id}`;
    const saved = [];

    for (const url of candidates) {
      if (saved.length >= MAX_DOWNLOADS_PER_PRODUCT) break;
      const ext = getExtFromUrl(url);
      const fname = ensureUniqueFilename(`${baseSlug}${saved.length === 0 ? '' : `-${saved.length + 1}`}${ext}`);
      try {
        await downloadFile(url, fname);
        saved.push(fname);
      } catch (e) {
        // try next candidate
        // console.warn(`Download failed for ${p.title}:`, e.message);
      }
    }

    if (saved.length > 0) {
      p.thumbnail = saved[0];
      p.images = saved;
      try {
        await p.save();
        downloadedFor++;
        console.log(`[UPDATED] ${p.title} -> ${saved.join(', ')}`);
      } catch (e) {
        failures++;
        console.warn(`[SAVE FAIL] ${p.title}: ${e.message}`);
      }
    } else {
      skipped++;
    }
  }

  console.log(`\nDone. Updated: ${downloadedFor}, Skipped: ${skipped}, Failures: ${failures}`);
  await mongoose.disconnect();
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
