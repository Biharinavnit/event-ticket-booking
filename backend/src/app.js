
const express = require("express");

const app = express();

// Middleware to parse JSON requests
app.use(express.json());

// Export app for testing
module.exports = app;
