require("dotenv").config();

const required = ["MONGO_URI", "JWT_SECRET"];

for (const key of required) {
  if (!process.env[key]) {
    // eslint-disable-next-line no-console
    console.warn(`⚠️  Missing env var: ${key} (set it in .env before real use)`);
  }
}

module.exports = {
  PORT: process.env.PORT || 5000,
  NODE_ENV: process.env.NODE_ENV || "development",
  MONGO_URI: process.env.MONGO_URI,
  JWT_SECRET: process.env.JWT_SECRET || "dev_secret_change_me",
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || "7d",
  CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME,
  CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY,
  CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET,
  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
  AUTH_RATE_LIMIT_WINDOW_MIN: Number(process.env.AUTH_RATE_LIMIT_WINDOW_MIN || 15),
  AUTH_RATE_LIMIT_MAX: Number(process.env.AUTH_RATE_LIMIT_MAX || 10),
  CHAT_RATE_LIMIT_WINDOW_MIN: Number(process.env.CHAT_RATE_LIMIT_WINDOW_MIN || 15),
  CHAT_RATE_LIMIT_MAX: Number(process.env.CHAT_RATE_LIMIT_MAX || 20),
  CHAT_REQUEST_TIMEOUT_MS: Number(process.env.CHAT_REQUEST_TIMEOUT_MS || 12000),
  GROQ_MODEL: process.env.GROQ_MODEL || "openai/gpt-oss-120b",
};
