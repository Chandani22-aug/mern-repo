require('dotenv').config();
const mongoose = require('mongoose');
const Product = require('../models/Product');

async function run() {
  const mongoUri = process.env.MONGODB_URI || process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/mern-shop';
  await mongoose.connect(mongoUri);
  const total = await Product.countDocuments();
  const local = await Product.countDocuments({ thumbnail: { $not: /^https?:/i } });
  const remote = total - local;
  console.log(JSON.stringify({ total, local, remote }));
  await mongoose.disconnect();
}

run().catch((e) => { console.error(e); process.exit(1); });
