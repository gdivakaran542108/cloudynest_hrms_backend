const { hash } = require('bcrypt');
const jwt = require('jsonwebtoken');

const {
  findUserForLogin,
  saveUserOtp,
  findUserByEmail,
  getLastOtpForUser,
  markOtpAsUsed,
  resetPasswordModel
} = require('../models/authModel');

const { comparePassword, hashPassword } = require('../utils/bcrypt');
const { generateOtp } = require('../utils/generateOTP');
const { sendOTPEmail } = require('../utils/mailer');

const verifyLogin = async (email, password) => {

  const user = await findUserForLogin(email);

  if (!user) return null;

  if (user.employee_status === "INACTIVE") {
    return { inactive: true };
  }

  if (user.employee_status === "DRAFT") {
    return { draft: true };
  }

  if (user.employee_status === "RETIRED" || user.employee_status === "RESIGNED") {
    return { retired: true };
  }

  if (user.employee_status === "ABSCONDED" || user.employee_status === "TERMINATED") {
    return { terminated: true };
  }

  if (!user.password_hash) {
    throw new Error('Password not set for user');
  }

  const isValid = await comparePassword(password, user.password_hash);
  if (!isValid) return null;

  const accessToken = jwt.sign(
    { userId: user.id, role: user.role_name },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES }
  );

  const refreshToken = jwt.sign(
    { userId: user.id, role: user.role_name },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: process.env.JWT_REFRESH_EXPIRES }
  );

  delete user.password_hash;

  return { user, accessToken, refreshToken };
};


const sentOtpToService = async (email) => {

  console.log("STEP 1 - Finding user");
  const user = await findUserByEmail(email);

  if (!user) return null;

  console.log(user.employee_status );
  
  if (user.employee_status === "INACTIVE") {
    return { inactive: true };
  }

  if (user.employee_status === "DRAFT") {
    return { draft: true };
  }

  if (user.employee_status === "RETIRED" || user.employee_status === "RESIGNED") {
    return { retired: true };
  }

  if (user.employee_status === "ABSCONDED" || user.employee_status === "TERMINATED") {
    return { terminated: true };
  }



  console.log("STEP 2 - Generating OTP");
  const otp = generateOtp();
  console.log("OTP:", otp);

  const expireAt = new Date(Date.now() + 5 * 60 * 1000);

  console.log("User found:", user);
  console.log("OTP:", otp);
  console.log("Expire At:", expireAt);

  console.log("STEP 3 - Saving OTP");
  await saveUserOtp(user.id, otp, expireAt);

  console.log("STEP 4 - Sending Email");
  await sendOTPEmail(user.emp_email, otp);

  console.log("DONE");


  return true;
};

const verifyOtpService = async (email, otp) => {

  // 1️⃣ Find user
  const user = await findUserByEmail(email);

  if (!user) {
    return { status: 404, message: "Email not registered" };
  }

  // 2️⃣ Get latest OTP
  const otpRecord = await getLastOtpForUser(user.id);


  // 3️⃣ Already used?
  if (otpRecord.is_used === 1) {
    return { status: 400, message: "OTP already used" };
  }

  // 4️⃣ Expired?
  if (new Date() > new Date(otpRecord.expire_at)) {
    return { status: 400, message: "OTP expired" };
  }

  // 5️⃣ Match?
  if (otpRecord.otp_code !== otp) {
    return { status: 400, message: "Invalid OTP" };
  }

  // 6️⃣ Mark as used
  await markOtpAsUsed(otpRecord.id);

  return { success: true };
};


const resetPasswordService = async (email, newPassword) => {

  console.log("Reset Password - Finding user by email:", email);
  const user = await findUserByEmail(email);

  console.log("User for password reset:", user);

  if (!user) {
    throw new Error('User not found');
  }

  const hashedPassword = await hashPassword(newPassword);

  const updated = await resetPasswordModel(user.id, hashedPassword);

  if (!updated) {
    throw new Error('Password update failed');
  }

  return true;
};



module.exports = {
  verifyLogin,
  sentOtpToService,
  verifyOtpService,
  resetPasswordService
};
