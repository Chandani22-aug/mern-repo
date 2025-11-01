require("dotenv").config();
const express = require('express');
const cors = require('cors');
const morgan = require("morgan");
const cookieParser = require("cookie-parser");
const path = require("path");
const authRoutes = require("./routes/Auth");
const productRoutes = require("./routes/Product");
const orderRoutes = require("./routes/Order");
const cartRoutes = require("./routes/Cart");
const brandRoutes = require("./routes/Brand");
const categoryRoutes = require("./routes/Category");
const userRoutes = require("./routes/User");
const addressRoutes = require('./routes/Address');
const reviewRoutes = require("./routes/Review");
const wishlistRoutes = require("./routes/Wishlist");
const imageProxyRoutes = require('./routes/ImageProxy');
const { connectToDB } = require("./database/db");

// server init
const server = express();

// database connection
connectToDB();

// middlewares
server.use(cors({
  origin: process.env.ORIGIN,
  credentials: true,
  exposedHeaders: ['X-Total-Count'],
  methods: ['GET','POST','PATCH','DELETE']
}));
server.use(express.json());
server.use(cookieParser());
server.use(morgan("tiny"));

/* ✅ Serve product images */
// __dirname is available by default in CommonJS
server.use('/uploads', express.static(path.join(__dirname, 'uploads')));

/* now all files placed in backend/uploads will be reachable at:
   http://localhost:8000/uploads/<filename>
*/

// routeMiddleware - all under /api prefix for Kubernetes Ingress
server.use("/api/auth", authRoutes);
server.use("/api/users", userRoutes);
server.use("/api/products", productRoutes);
server.use("/api/orders", orderRoutes);
server.use("/api/cart", cartRoutes);
server.use("/api/brands", brandRoutes);
server.use("/api/categories", categoryRoutes);
server.use("/api/address", addressRoutes);
server.use("/api/reviews", reviewRoutes);
server.use("/api/wishlist", wishlistRoutes);
server.use('/api/', imageProxyRoutes);

server.get("/", (req, res) => {
  res.status(200).json({ message:'running' });
});

server.listen(8000, () => {
  console.log('server [STARTED] ~ http://localhost:8000');
});
