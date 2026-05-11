const express = require("express");
const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

app.get("/health", (req, res) => {
  res.status(200).json({ status: "ok", version: process.env.APP_VERSION || "local" });
});

app.get("/", (req, res) => {
  res.json({ message: "Hello from my-api" });
});

// Solo inicia el servidor si este archivo es el entry point
if (require.main === module) {
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
}

module.exports = app; // exportar para tests
