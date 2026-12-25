const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/workerController");
const bookingCtrl = require("../controllers/bookingController");
const { authenticate, requireApprovedWorker } = require("../middleware/auth");
const { requireRole } = require("../middleware/role");
const upload = require("../middleware/upload");

router.post("/apply", authenticate, requireRole("customer"), upload.single("photo"), ctrl.applyAsWorker);
router.get("/", ctrl.getNearbyWorkers);
router.get("/nearby", ctrl.getNearbyWorkers);
router.get("/profile", authenticate, requireApprovedWorker, ctrl.getWorkerProfile);
router.patch("/profile", authenticate, requireApprovedWorker, ctrl.updateWorkerProfile);
router.post("/profile/photo", authenticate, requireApprovedWorker, upload.single("photo"), ctrl.updateWorkerPhoto);
router.patch("/availability", authenticate, requireApprovedWorker, ctrl.updateAvailability);
router.get("/bookings", authenticate, requireApprovedWorker, bookingCtrl.getWorkerBookings);
router.get("/me/bookings", authenticate, requireApprovedWorker, bookingCtrl.getWorkerBookings);
router.patch("/bookings/:id/accept", authenticate, requireApprovedWorker, bookingCtrl.acceptBooking);
router.patch("/bookings/:id/reject", authenticate, requireApprovedWorker, bookingCtrl.rejectBooking);
router.patch("/bookings/:id/complete", authenticate, requireApprovedWorker, bookingCtrl.completeBooking);
router.get("/:id", ctrl.getWorkerById);

module.exports = router;
