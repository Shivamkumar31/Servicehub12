const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/bookingController");
const { authenticate, requireApprovedWorker } = require("../middleware/auth");
const { requireRole } = require("../middleware/role");

/**
 * @swagger
 * tags:
 *   name: Bookings
 */

/**
 * @swagger
 * /bookings:
 *   post:
 *     summary: Create a booking (customer)
 *     tags: [Bookings]
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [workerId, serviceDate, serviceTime]
 *             properties:
 *               workerId: { type: string }
 *               serviceDate: { type: string, example: "2026-08-20" }
 *               serviceTime: { type: string, example: "14:30" }
 *               notes: { type: string }
 *               serviceAddress: { type: string, description: "Optional override — defaults to your saved profile address" }
 *               lat: { type: number }
 *               lng: { type: number }
 *     responses:
 *       201: { description: Booking created (status PENDING) }
 */
router.post("/", authenticate, requireRole("customer"), ctrl.createBooking);

/**
 * @swagger
 * /bookings/my:
 *   get:
 *     summary: Get my bookings (customer) — identity taken from JWT
 *     tags: [Bookings]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: My bookings }
 */
router.get("/my", authenticate, requireRole("customer"), ctrl.getMyBookings);

/**
 * @swagger
 * /bookings/{id}:
 *   get:
 *     summary: Get a single booking (only the customer or worker on it can view)
 *     tags: [Bookings]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Booking detail }
 */
router.get("/:id", authenticate, ctrl.getBookingById);

/**
 * @swagger
 * /bookings/{id}/status:
 *   patch:
 *     summary: Worker updates booking status (ACCEPTED/REJECTED/IN_PROGRESS/COMPLETED)
 *     tags: [Bookings]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [status]
 *             properties:
 *               status: { type: string, enum: [ACCEPTED, REJECTED, IN_PROGRESS, COMPLETED] }
 *     responses:
 *       200: { description: Updated booking }
 */
router.patch("/:id/status", authenticate, requireApprovedWorker, ctrl.updateBookingStatus);

/**
 * @swagger
 * /bookings/{id}/cancel:
 *   patch:
 *     summary: Customer cancels their own PENDING booking
 *     tags: [Bookings]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Cancelled booking }
 */
router.patch("/:id/cancel", authenticate, requireRole("customer"), ctrl.cancelBooking);

module.exports = router;
