const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/userController");
const { authenticate } = require("../middleware/auth");
const { requireRole } = require("../middleware/role");

/**
 * @swagger
 * tags:
 *   name: Users
 */

/**
 * @swagger
 * /users/me:
 *   get:
 *     summary: Get my profile
 *     tags: [Users]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: My profile }
 *   patch:
 *     summary: Update my profile (name/address)
 *     tags: [Users]
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name: { type: string }
 *               address: { type: string }
 *     responses:
 *       200: { description: Updated profile }
 */
router.get("/me", authenticate, requireRole("customer", "admin"), ctrl.getMe);
router.patch("/me", authenticate, requireRole("customer", "admin"), ctrl.updateMe);
router.get("/profile", authenticate, requireRole("customer", "admin"), ctrl.getMe);
router.patch("/profile", authenticate, requireRole("customer", "admin"), ctrl.updateMe);

/**
 * @swagger
 * /users/me/location:
 *   patch:
 *     summary: Save my location once — bookings default to this instead of asking again
 *     tags: [Users]
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [lat, lng]
 *             properties:
 *               lat: { type: number }
 *               lng: { type: number }
 *               address: { type: string }
 *     responses:
 *       200: { description: Updated location }
 */
router.patch(
  "/me/location",
  authenticate,
  requireRole("customer", "admin"),
  ctrl.updateMyLocation
);

module.exports = router;
