const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/adminController");
const { authenticate } = require("../middleware/auth");
const { requireRole } = require("../middleware/role");

/**
 * @swagger
 * tags:
 *   name: Admin
 */

/**
 * @swagger
 * /admin/workers/pending:
 *   get:
 *     summary: List workers awaiting verification (admin)
 *     tags: [Admin]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Pending worker applications }
 */
router.get("/workers/pending", authenticate, requireRole("ADMIN"), ctrl.getPendingWorkers);

/**
 * @swagger
 * /admin/workers/{id}/verify:
 *   patch:
 *     summary: Approve or reject a worker application (admin)
 *     tags: [Admin]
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
 *               status: { type: string, enum: [VERIFIED, REJECTED] }
 *               note: { type: string }
 *     responses:
 *       200: { description: Reviewed worker }
 */
router.patch("/workers/:id/verify", authenticate, requireRole("ADMIN"), ctrl.reviewWorker);

/**
 * @swagger
 * /admin/users/{id}/suspend:
 *   patch:
 *     summary: Suspend a user or worker account (admin)
 *     tags: [Admin]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Account suspended }
 */
router.patch("/users/:id/suspend", authenticate, requireRole("ADMIN"), ctrl.suspendUser);

module.exports = router;
