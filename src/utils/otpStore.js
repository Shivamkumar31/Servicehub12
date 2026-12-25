/**
 * MOCK OTP layer — no SMS provider wired up yet.
 * In-memory store keyed by phone. Swap this for Twilio/MSG91 + Redis (with TTL)
 * before going to production; in-memory means OTPs are lost on restart and
 * won't work across multiple server instances.
 */
const store = new Map(); // phone -> { otp, expiresAt }

const OTP_TTL_MS = 5 * 60 * 1000; // 5 minutes

const generateOtp = () => String(Math.floor(100000 + Math.random() * 900000));

const requestOtp = (phone) => {
  const otp = generateOtp();
  store.set(phone, { otp, expiresAt: Date.now() + OTP_TTL_MS });
  // eslint-disable-next-line no-console
  console.log(`📱 [MOCK SMS] OTP for ${phone}: ${otp} (valid 5 min)`);
  return otp;
};

const verifyOtp = (phone, otp) => {
  const record = store.get(phone);
  if (!record) return false;
  if (Date.now() > record.expiresAt) {
    store.delete(phone);
    return false;
  }
  const valid = record.otp === String(otp);
  if (valid) store.delete(phone);
  return valid;
};

module.exports = { requestOtp, verifyOtp };
