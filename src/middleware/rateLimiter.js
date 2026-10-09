const rateLimit = require("express-rate-limit");
const {
  AUTH_RATE_LIMIT_WINDOW_MIN,
  AUTH_RATE_LIMIT_MAX,
  CHAT_RATE_LIMIT_WINDOW_MIN,
  CHAT_RATE_LIMIT_MAX,
} = require("../config/env");

// Applied to login/register/otp routes so brute-forcing credentials/OTPs is slow
const authLimiter = rateLimit({
  windowMs: AUTH_RATE_LIMIT_WINDOW_MIN * 60 * 1000,
  max: AUTH_RATE_LIMIT_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many attempts, please try again later" },
});

const chatLimiter = rateLimit({
  windowMs: CHAT_RATE_LIMIT_WINDOW_MIN * 60 * 1000,
  max: CHAT_RATE_LIMIT_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many chat requests, please try again later" },
});

module.exports = { authLimiter, chatLimiter };
