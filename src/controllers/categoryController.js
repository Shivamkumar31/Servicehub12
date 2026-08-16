const Category = require("../models/Category");
const { ok, fail } = require("../utils/response");
const { asyncHandler } = require("../middleware/errorHandler");

const slugify = (str) =>
  str.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

// GET /api/v1/categories  (public)
exports.listCategories = asyncHandler(async (req, res) => {
  const categories = await Category.find({ isActive: true }).sort({ name: 1 });
  return ok(res, { categories });
});

// POST /api/v1/categories  (protected ADMIN)
exports.createCategory = asyncHandler(async (req, res) => {
  const { name, icon, description } = req.body;
  if (!name) return fail(res, "name is required");

  const category = await Category.create({
    name,
    slug: slugify(name),
    icon: icon || "",
    description: description || "",
  });
  return ok(res, { category }, 201);
});

// PATCH /api/v1/categories/:id  (protected ADMIN)
exports.updateCategory = asyncHandler(async (req, res) => {
  const { name, icon, description, isActive } = req.body;
  const update = {};
  if (name) {
    update.name = name;
    update.slug = slugify(name);
  }
  if (icon !== undefined) update.icon = icon;
  if (description !== undefined) update.description = description;
  if (isActive !== undefined) update.isActive = isActive;

  const category = await Category.findByIdAndUpdate(req.params.id, update, { new: true });
  if (!category) return fail(res, "Category not found", 404);
  return ok(res, { category });
});

// DELETE /api/v1/categories/:id  (protected ADMIN) — soft delete
exports.deleteCategory = asyncHandler(async (req, res) => {
  const category = await Category.findByIdAndUpdate(
    req.params.id,
    { isActive: false },
    { new: true }
  );
  if (!category) return fail(res, "Category not found", 404);
  return ok(res, { message: "Category deactivated" });
});
