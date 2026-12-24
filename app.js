const express = require("express");

const app = express();

// Configuration
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.set("view engine", "ejs");
app.set("views", "./views");

// Routes will be added here

module.exports = app;