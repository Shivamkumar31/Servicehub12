const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/workerController");
const bookingCtrl = require("../controllers/bookingController");
const { authenticate } = require("../middleware/auth");
const { requireRole, requireVerifiedWorker } = require("../middleware/role");
const upload = require("../middleware/upload");

/**
 * @swagger
 * tags:
 *   name: Workers
 */

/**
 * @swagger
 * /workers/apply:
 *   post:
 *     summary: Apply to become a worker (adds WORKER role, status PENDING until admin verifies)
 *     tags: [Workers]
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [categoryId, address, lat, lng]
 *             properties:
 *               categoryId: { type: string }
 *               experience: { type: number }
 *               description: { type: string }
 *               address: { type: string }
 *               lat: { type: number }
 *               lng: { type: number }
 *               photo: { type: string, format: binary }
 *     responses:
 *       201: { description: Worker application submitted (PENDING) }
 */
router.post(
  "/apply",
  authenticate,
  requireRole("USER", "WORKER"),
  upload.single("photo"),
  ctrl.applyAsWorker
);

/**
 * @swagger
 * /workers/nearby:
 *   get:
 *     summary: Find verified, available workers near a location (public)
 *     tags: [Workers]
 *     parameters:
 *       - in: query
 *         name: category
 *         schema: { type: string }
 *       - in: query
 *         name: lat
 *         schema: { type: number }
 *       - in: query
 *         name: lng
 *         schema: { type: number }
 *       - in: query
 *         name: radiusKm
 *         schema: { type: number, default: 25 }
 *     responses:
 *       200: { description: List of nearby workers, sorted by distance }
 */
router.get("/nearby", ctrl.getNearbyWorkers);

/**
 * @swagger
 * /workers/me/bookings:
 *   get:
 *     summary: Get bookings assigned to me (worker) — identity taken from JWT, not URL
 *     tags: [Workers]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: My bookings as a worker }
 */
router.get("/me/bookings", authenticate, requireVerifiedWorker, bookingCtrl.getWorkerBookings);

/**
 * @swagger
 * /workers/me:
 *   patch:
 *     summary: Update my worker profile (experience/description/availability)
 *     tags: [Workers]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Updated worker profile }
 */
router.patch("/me", authenticate, requireRole("WORKER"), ctrl.updateMyWorkerProfile);

/**
 * @swagger
 * /workers/{id}:
 *   get:
 *     summary: Get a public worker profile
 *     tags: [Workers]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Worker profile }
 */
router.get("/:id", ctrl.getWorkerById);

module.exports = router;
