const app = require("./app");
const connectDB = require("./config/db");
const { PORT } = require("./config/env");

const start = async () => {
  await connectDB();
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`✅ ServiceHub backend running on http://localhost:${PORT}`);
    console.log(`📘 Swagger docs at http://localhost:${PORT}/api-docs`);
  });
};

start();
