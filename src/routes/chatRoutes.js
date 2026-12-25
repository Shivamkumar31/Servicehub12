const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/chatController");
const { chatLimiter } = require("../middleware/rateLimiter");

/**
 * @swagger
 * /chat:
 *   post:
 *     summary: Get a reply from the Getworkfy chat assistant
 *     tags: [Chat]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [messages]
 *             properties:
 *               messages:
 *                 type: array
 *                 minItems: 1
 *                 maxItems: 10
 *                 items:
 *                   type: object
 *                   required: [role, content]
 *                   properties:
 *                     role: { type: string, enum: [user, assistant] }
 *                     content: { type: string, maxLength: 1000 }
 *     responses:
 *       200:
 *         description: Assistant reply
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 reply: { type: string }
 *       400: { description: Invalid chat request }
 *       429: { description: Too many chat requests }
 *       503: { description: Chat service is not configured }
 */
router.post("/", chatLimiter, ctrl.chat);

module.exports = router;
