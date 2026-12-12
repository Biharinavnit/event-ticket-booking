
const express = require("express");
const authRoutes = require("./routes/authRoutes");

const app = express();

// Middleware to parse incoming JSON requests
app.use(express.json());

// Authentication routes
app.use("/api/auth", authRoutes);

module.exports = app;
