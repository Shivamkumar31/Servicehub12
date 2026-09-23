const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/adminController");
const { authenticate } = require("../middleware/auth");
const { requireAdmin } = require("../middleware/role");

const adminOnly = [authenticate, requireAdmin];

router.get("/workers", ...adminOnly, ctrl.getWorkers);
router.get("/worker-applications", ...adminOnly, ctrl.getWorkerApplications);
router.patch("/workers/:id/approve", ...adminOnly, ctrl.approveWorker);
router.patch("/workers/:id/reject", ...adminOnly, ctrl.rejectWorker);
router.patch("/workers/:id/suspend", ...adminOnly, ctrl.suspendWorker);
router.patch("/workers/:id/activate", ...adminOnly, ctrl.activateWorker);
router.patch("/users/:id/suspend", ...adminOnly, ctrl.suspendUser);

module.exports = router;
