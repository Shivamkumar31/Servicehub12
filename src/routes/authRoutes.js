const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/authController");
const { authenticate } = require("../middleware/auth");
const { authLimiter } = require("../middleware/rateLimiter");

/**
 * @swagger
 * tags:
 *   name: Auth
 */

/**
 * @swagger
 * /auth/register:
 *   post:
 *     summary: Register a new customer account (email + password)
 *     tags: [Auth]
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, email, password]
 *             properties:
 *               name: { type: string }
 *               email: { type: string }
 *               password: { type: string }
 *               address: { type: string }
 *               lat: { type: number }
 *               lng: { type: number }
 *     responses:
 *       201: { description: Account created, returns token }
 */
router.post("/register", authLimiter, ctrl.register);

/**
 * @swagger
 * /auth/login:
 *   post:
 *     summary: Login with email + password
 *     tags: [Auth]
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email: { type: string }
 *               password: { type: string }
 *     responses:
 *       200: { description: Returns JWT token }
 */
router.post("/login", authLimiter, ctrl.login);

/**
 * @swagger
 * /auth/google:
 *   post:
 *     summary: Login/register via Google (client sends Google id_token)
 *     tags: [Auth]
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [idToken]
 *             properties:
 *               idToken: { type: string }
 *     responses:
 *       200: { description: Returns JWT token }
 */
router.post("/google", authLimiter, ctrl.googleAuth);

/**
 * @swagger
 * /auth/otp/request:
 *   post:
 *     summary: Request an OTP for phone-based login (used by workers primarily)
 *     tags: [Auth]
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [phone]
 *             properties:
 *               phone: { type: string }
 *     responses:
 *       200: { description: OTP sent (logged server-side in dev — no SMS provider wired yet) }
 */
router.post("/otp/request", authLimiter, ctrl.requestOtp);

/**
 * @swagger
 * /auth/otp/verify:
 *   post:
 *     summary: Verify OTP and login (creates account on first use)
 *     tags: [Auth]
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [phone, otp]
 *             properties:
 *               phone: { type: string }
 *               otp: { type: string }
 *               name: { type: string }
 *     responses:
 *       200: { description: Returns JWT token }
 */
router.post("/otp/verify", authLimiter, ctrl.verifyOtp);

/**
 * @swagger
 * /auth/me:
 *   get:
 *     summary: Get the currently logged-in account
 *     tags: [Auth]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Current user }
 */
router.get("/me", authenticate, ctrl.me);

module.exports = router;
