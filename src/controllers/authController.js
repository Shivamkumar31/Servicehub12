const { OAuth2Client } = require("google-auth-library");
const User = require("../models/User");
const WorkerProfile = require("../models/WorkerProfile");
const { hashPassword, comparePassword } = require("../utils/password");
const { signToken } = require("../utils/jwt");
const { ok, fail } = require("../utils/response");
const { asyncHandler } = require("../middleware/errorHandler");
const otpStore = require("../utils/otpStore");
const { GOOGLE_CLIENT_ID } = require("../config/env");

const googleClient = GOOGLE_CLIENT_ID ? new OAuth2Client(GOOGLE_CLIENT_ID) : null;

const issueSession = (user) => {
  const token = signToken({ userId: user._id.toString(), role: user.role });
  return { token, user: user.toSafeJSON() };
};

// POST /api/v1/auth/register  (customer signup — email + password)
exports.register = asyncHandler(async (req, res) => {
  const { name, email, password, address, lat, lng } = req.body;

  if (!name || !email || !password) {
    return fail(res, "name, email and password are required");
  }
  if (password.length < 6) {
    return fail(res, "Password must be at least 6 characters");
  }

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) return fail(res, "Email already registered", 409);

  const passwordHash = await hashPassword(password);

  const user = await User.create({
    name,
    email: email.toLowerCase(),
    passwordHash,
    customerProfile: {
      address: address || "",
      location:
        lat !== undefined && lng !== undefined
          ? { type: "Point", coordinates: [Number(lng), Number(lat)] }
          : undefined,
    },
  });

  return ok(res, issueSession(user), 201);
});

// POST /api/v1/auth/login  (email + password)
exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return fail(res, "email and password are required");

  const user = await User.findOne({ email: email.toLowerCase() }).select("+passwordHash");
  if (!user || !user.passwordHash) {
    return fail(res, "Invalid credentials", 401);
  }

  const valid = await comparePassword(password, user.passwordHash);
  if (!valid) return fail(res, "Invalid credentials", 401);

  if (!user.isActive) return fail(res, "Account is deactivated", 403);

  return ok(res, issueSession(user));
});

// POST /api/v1/auth/google  { idToken }
// Client (web/mobile) does Google sign-in, sends the id_token here to verify.
exports.googleAuth = asyncHandler(async (req, res) => {
  if (!googleClient) {
    return fail(res, "Google login not configured on this server", 501);
  }
  const { idToken } = req.body;
  if (!idToken) return fail(res, "idToken is required");

  const ticket = await googleClient.verifyIdToken({
    idToken,
    audience: GOOGLE_CLIENT_ID,
  });
  const payload = ticket.getPayload();

  let user = await User.findOne({
    $or: [{ googleId: payload.sub }, { email: payload.email?.toLowerCase() }],
  });

  if (!user) {
    user = await User.create({
      name: payload.name || "Google User",
      email: payload.email?.toLowerCase(),
      googleId: payload.sub,
      avatarUrl: payload.picture,
      isEmailVerified: true,
    });
  } else if (!user.googleId) {
    user.googleId = payload.sub;
    await user.save();
  }

  if (!user.isActive) return fail(res, "Account is deactivated", 403);

  return ok(res, issueSession(user));
});

// POST /api/v1/auth/otp/request  { phone }
// Used by: customers who want phone-only login, and by workers (primary login method)
exports.requestOtp = asyncHandler(async (req, res) => {
  const { phone } = req.body;
  if (!phone) return fail(res, "phone is required");

  otpStore.requestOtp(phone);
  // Never return the OTP in the response in real deployments — it's logged
  // server-side only (mock SMS). Kept generic so phone enumeration isn't trivial.
  return ok(res, { message: "OTP sent" });
});

// POST /api/v1/auth/otp/verify  { phone, otp, name? }
// If no account exists for this phone yet, one is created as a customer.
exports.verifyOtp = asyncHandler(async (req, res) => {
  const { phone, otp, name } = req.body;
  if (!phone || !otp) return fail(res, "phone and otp are required");

  const valid = otpStore.verifyOtp(phone, otp);
  if (!valid) return fail(res, "Invalid or expired OTP", 401);

  let user = await User.findOne({ "customerProfile.phone": phone });
  if (!user) {
    user = await User.create({
      name: name || `User-${phone.slice(-4)}`,
      customerProfile: { phone },
      isPhoneVerified: true,
    });
  } else if (!user.isPhoneVerified) {
    user.isPhoneVerified = true;
    await user.save();
  }

  if (!user.isActive) return fail(res, "Account is deactivated", 403);

  return ok(res, issueSession(user));
});

// GET /api/v1/auth/me  (protected)
exports.me = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) return fail(res, "User not found", 404);
  const safeUser = user.toSafeJSON();
  const workerProfile = await WorkerProfile.findOne({ userId: user._id }).populate(
    "serviceCategory",
    "name slug icon"
  );
  return ok(res, {
    user: {
      ...safeUser,
      workerProfile: workerProfile || null,
    },
  });
});
