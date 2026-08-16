const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/categoryController");
const { authenticate } = require("../middleware/auth");
const { requireRole } = require("../middleware/role");

/**
 * @swagger
 * tags:
 *   name: Categories
 */

/**
 * @swagger
 * /categories:
 *   get:
 *     summary: List active service categories (public)
 *     tags: [Categories]
 *     responses:
 *       200: { description: List of categories }
 *   post:
 *     summary: Create a category (admin)
 *     tags: [Categories]
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name]
 *             properties:
 *               name: { type: string }
 *               icon: { type: string }
 *               description: { type: string }
 *     responses:
 *       201: { description: Category created }
 */
router.get("/", ctrl.listCategories);
router.post("/", authenticate, requireRole("ADMIN"), ctrl.createCategory);

/**
 * @swagger
 * /categories/{id}:
 *   patch:
 *     summary: Update a category (admin)
 *     tags: [Categories]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Updated category }
 *   delete:
 *     summary: Deactivate a category (admin, soft delete)
 *     tags: [Categories]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Category deactivated }
 */
router.patch("/:id", authenticate, requireRole("ADMIN"), ctrl.updateCategory);
router.delete("/:id", authenticate, requireRole("ADMIN"), ctrl.deleteCategory);

module.exports = router;
