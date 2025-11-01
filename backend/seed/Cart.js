const Cart = require("../models/Cart");
const Product = require("../models/Product");

const cartItems = [
  {
    _id: "65c357fe2f21c40d167c276b",
    user: "65b8e564ea5ce114184ccb96",
    product: "65a7e45902e12c44f5994453",
    quantity: 1,
  },
  {
    _id: "65c3581d2f21c40d167c278f",
    user: "65b8e564ea5ce114184ccb96",
    product: "65a7e45902e12c44f599445d",
    quantity: 4,
  },
  {
    _id: "65c3584f2f21c40d167c27f5",
    user: "65b8e564ea5ce114184ccb96",
    product: "65a7e45902e12c44f59944a1",
    quantity: 2,
  },
];

exports.seedCart = async () => {
  try {
    await Cart.deleteMany({});
    // Keep only items referencing existing products
    const existingProducts = new Set(
      (await Product.find({}).select("_id")).map((p) => String(p._id))
    );
    const filtered = cartItems.filter((c) => existingProducts.has(String(c.product)));
    await Cart.insertMany(filtered);
    console.log(`Cart seeded successfully (inserted ${filtered.length} items)`);
  } catch (error) {
    console.log(error);
  }
};
