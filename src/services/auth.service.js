const argon2 = require("argon2");

const authRepository = require("../repositories/auth.repository");

const jwt = require("jsonwebtoken");
const tokenService = require("./token.service");
const prisma = require("../config/prisma");
const crypto = require("crypto");
const emailService = require("./email.service");

const register = async ({ name, email, password }) => {
  const normalizedEmail = email.trim().toLowerCase();

  const existingUser = await authRepository.findUserByEmail(
    normalizedEmail
  );

  if (existingUser) {
    throw new Error("Email already exists");
  }

  const passwordHash = await argon2.hash(password, {
    type: argon2.argon2id,
  });

  const user = await authRepository.createUser({
    name,
    email: normalizedEmail,
    passwordHash,
  });

  // Tạo OTP xác minh email
  const otp = crypto.randomInt(0, 1000000)
    .toString()
    .padStart(6, "0");

  const otpHash = await argon2.hash(otp, {
    type: argon2.argon2id,
  });

  const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

  await prisma.$transaction(async (tx) => {
    await authRepository.createEmailVerificationOtp(
      {
        userId: user.id,
        otpHash,
        expiresAt,
      },
      tx
    );
  });

  // Gửi OTP qua email
  try {
    await emailService.sendEmailVerificationOtp(
      normalizedEmail,
      otp
    );
  } catch (error) {
    console.error("Failed to send verification email:", error);
    throw error;
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    isVerified: user.isVerified,
    message: "Registration successful. Please verify your email.",
  };
};

const verifyEmail = async ({ email, otp }) => {
  const normalizedEmail = email.trim().toLowerCase();

  // Tìm User
  const user = await authRepository.findUserByEmail(normalizedEmail);

 if (!user) {
  const error = new Error("Unable to resend verification OTP");
  error.statusCode = 404;
  throw error;
}

  // Kiểm tra email đã xác minh chưa
  if (user.isVerified) {
  const error = new Error("Email is already verified");
  error.statusCode = 409;
  throw error;
}

  // Tìm OTP còn hiệu lực
  const verificationOtp =
    await authRepository.findActiveEmailVerificationOtp(user.id);

  if (!verificationOtp) {
    throw new Error("Invalid or expired OTP");
  }

  // Giới hạn tối đa 5 lần nhập sai
  if (verificationOtp.attempts >= 5) {
    throw new Error("Too many OTP attempts");
  }

  // So sánh OTP với hash trong database
  const isValidOtp = await argon2.verify(
    verificationOtp.otpHash,
    otp
  );

  if (!isValidOtp) {
    await authRepository.updateEmailVerificationOtp(
      verificationOtp.id,
      {
        attempts: {
          increment: 1,
        },
      }
    );

    throw new Error("Invalid or expired OTP");
  }

  // Xác minh OTP và cập nhật User
  await prisma.$transaction(async (tx) => {
    await authRepository.updateEmailVerificationOtp(
      verificationOtp.id,
      {
        usedAt: new Date(),
      },
      tx
    );

    await tx.user.update({
      where: {
        id: user.id,
      },
      data: {
        isVerified: true,
      },
    });
  });

  return {
    id: user.id,
    email: user.email,
    isVerified: true,
    message: "Email verified successfully",
  };
};

const login = async ({ email, password }) => {
  // 1. Chuẩn hóa email
  const normalizedEmail = email.trim().toLowerCase();

  // 2. Tìm user
  const user = await authRepository.findUserByEmail(
    normalizedEmail
  );

  if (!user) {
    const error = new Error("Invalid email or password");
    error.statusCode = 401;
    throw error;
  }

  // 3. Kiểm tra password
  const isPasswordValid = await argon2.verify(
    user.passwordHash,
    password
  );

  if (!isPasswordValid) {
    const error = new Error("Invalid email or password");
    error.statusCode = 401;
    throw error;
  }

  // 4. Tạo Access Token và Refresh Token
  const tokens = tokenService.generateTokenPair(user);

  // 5. Hash Refresh Token trước khi lưu database
  const refreshTokenHash = await argon2.hash(
    tokens.refreshToken,
    {
      type: argon2.argon2id,
    }
  );

  // 6. Lấy thời điểm hết hạn từ JWT
  const decodedToken = jwt.decode(tokens.refreshToken);

  const expiresAt = new Date(decodedToken.exp * 1000);

  // 7. Lưu refresh session
  await authRepository.createRefreshSession({
    userId: user.id,
    tokenHash: refreshTokenHash,
    expiresAt,
  });

  // 8. Loại bỏ passwordHash khỏi user
  const { passwordHash, ...safeUser } = user;

  // 9. Trả kết quả
  return {
    user: safeUser,
    tokens,
  };
};


const refreshTokens = async (refreshToken) => {
  // 1. Kiểm tra Refresh Token có được gửi lên không
  if (!refreshToken) {
    const error = new Error("Refresh token is required");
    error.statusCode = 400;
    throw error;
  }

  // 2. Xác minh JWT
  let decoded;

  try {
    decoded = jwt.verify(
      refreshToken,
      process.env.JWT_REFRESH_SECRET,
      {
        algorithms: ["HS256"],
      }
    );
  } catch (error) {
    const authError = new Error("Invalid or expired refresh token");
    authError.statusCode = 401;
    throw authError;
  }

  // 3. Kiểm tra loại token và user ID
  if (
    decoded.type !== "refresh" ||
    typeof decoded.sub !== "string"
  ) {
    const error = new Error("Invalid refresh token");
    error.statusCode = 401;
    throw error;
  }

  // 4. Tìm các Refresh Session đang hoạt động
  const sessions =
    await authRepository.findActiveRefreshSessions(decoded.sub);

  // 5. Tìm Session có hash khớp với Refresh Token
  let matchedSession = null;

  for (const session of sessions) {
    const isMatch = await argon2.verify(
      session.tokenHash,
      refreshToken
    );

    if (isMatch) {
      matchedSession = session;
      break;
    }
  }

  if (!matchedSession) {
    const error = new Error("Refresh session not found or revoked");
    error.statusCode = 401;
    throw error;
  }

  // 6. Tìm người dùng
  const user = await authRepository.findUserById(decoded.sub);

  if (!user) {
    const error = new Error("User not found");
    error.statusCode = 401;
    throw error;
  }

  // 7. Tạo cặp token mới
  const tokens = tokenService.generateTokenPair(user);

  // 8. Hash Refresh Token mới
  const newTokenHash = await argon2.hash(
    tokens.refreshToken,
    {
      type: argon2.argon2id,
    }
  );

  const newDecodedToken = jwt.decode(tokens.refreshToken);
  const expiresAt = new Date(newDecodedToken.exp * 1000);

  // 9. Thu hồi Session cũ và tạo Session mới
  await prisma.$transaction(async (tx) => {
    await authRepository.revokeRefreshSession(
      matchedSession.id,
      tx
    );

    await authRepository.createRefreshSession(
      {
        userId: user.id,
        tokenHash: newTokenHash,
        expiresAt,
      },
      tx
    );
  });

  // 10. Trả kết quả
  return {
    user,
    tokens,
  };
};


const logout = async (refreshToken) => {
  if (!refreshToken) {
    const error = new Error("Refresh token is required");
    error.statusCode = 400;
    throw error;
  }

  let decoded;

  try {
    decoded = jwt.verify(
      refreshToken,
      process.env.JWT_REFRESH_SECRET,
      {
        algorithms: ["HS256"],
      }
    );
  } catch (error) {
    const authError = new Error("Invalid or expired refresh token");
    authError.statusCode = 401;
    throw authError;
  }

  if (
    decoded.type !== "refresh" ||
    typeof decoded.sub !== "string"
  ) {
    const error = new Error("Invalid refresh token");
    error.statusCode = 401;
    throw error;
  }

  const sessions =
    await authRepository.findActiveRefreshSessions(decoded.sub);

  let matchedSession = null;

  for (const session of sessions) {
    const isMatch = await argon2.verify(
      session.tokenHash,
      refreshToken
    );

    if (isMatch) {
      matchedSession = session;
      break;
    }
  }

  if (!matchedSession) {
    const error = new Error("Refresh session not found or revoked");
    error.statusCode = 401;
    throw error;
  }

  await authRepository.revokeRefreshSession(matchedSession.id);

  return true;
};
const logoutAllDevices = async (userId) => {
  const result =
    await authRepository.revokeAllRefreshSessions(userId);

  return {
    revokedSessions: result.count,
  };
};


const forgotPassword = async ({ email }) => {
  const normalizedEmail = email.trim().toLowerCase();

  // 1. Tìm người dùng
  const user = await authRepository.findUserByEmail(
    normalizedEmail
  );

  // Không tiết lộ email có tồn tại hay không
  if (!user) {
    return;
  }

  // 2. Tạo OTP ngẫu nhiên gồm 6 chữ số
  const otp = crypto
    .randomInt(0, 1000000)
    .toString()
    .padStart(6, "0");

  // 3. Hash OTP
  const otpHash = await argon2.hash(otp, {
    type: argon2.argon2id,
  });

  // 4. Tính thời gian hết hạn: 5 phút
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

  // 5. Vô hiệu hóa OTP cũ và tạo OTP mới
  await prisma.$transaction(async (tx) => {
    await authRepository.invalidateActivePasswordResetOtps(
      user.id,
      tx
    );

    await authRepository.createPasswordResetOtp(
      {
        userId: user.id,
        otpHash,
        expiresAt,
      },
      tx
    );
  });

  // 6. Gửi OTP qua Email
  try {
    await emailService.sendPasswordResetOtp(
      normalizedEmail,
      otp
    );
  } catch (error) {
    // Không giữ OTP còn hiệu lực nếu gửi email thất bại
    await authRepository.invalidateActivePasswordResetOtps(
      user.id
    );

    throw error;
  }
};

const verifyResetOtp = async ({ email, otp }) => {
  const normalizedEmail = email.trim().toLowerCase();

  const user = await authRepository.findUserByEmail(normalizedEmail);

  if (!user) {
    throw new Error("Invalid or expired OTP");
  }

  const resetOtp = await authRepository.findActivePasswordResetOtp(user.id);

  if (!resetOtp) {
    throw new Error("Invalid or expired OTP");
  }

  // Giới hạn tối đa 5 lần nhập OTP
  if (resetOtp.attempts >= 5) {
    throw new Error("Too many OTP attempts");
  }

  const isValidOtp = await argon2.verify(resetOtp.otpHash, otp);

  if (!isValidOtp) {
    await authRepository.updatePasswordResetOtp(resetOtp.id, {
      attempts: {
        increment: 1,
      },
    });

    throw new Error("Invalid or expired OTP");
  }

  // Tạo token đặt lại mật khẩu, chỉ có hiệu lực 10 phút
  const resetToken = crypto.randomBytes(32).toString("hex");
  const resetTokenHash = await argon2.hash(resetToken, {
    type: argon2.argon2id,
  });

  const resetTokenExpiresAt = new Date(Date.now() + 10 * 60 * 1000);

  await prisma.$transaction(async (tx) => {
    await authRepository.updatePasswordResetOtp(
      resetOtp.id,
      {
        usedAt: new Date(),
        resetTokenHash,
        resetTokenExpiresAt,
      },
      tx
    );
  });

  return {
    resetToken,
    expiresIn: "10 minutes",
  };
};

const resetPassword = async ({ resetToken, newPassword }) => {
  // Tìm các OTP đã xác minh và chưa hết hạn
  const resetRecords = await prisma.passwordResetOtp.findMany({
    where: {
      usedAt: {
        not: null,
      },
      resetTokenExpiresAt: {
        gt: new Date(),
      },
      resetTokenHash: {
        not: null,
      },
    },
  });

  let matchedRecord = null;

  // So sánh resetToken với hash lưu trong database
  for (const record of resetRecords) {
    const isMatch = await argon2.verify(
      record.resetTokenHash,
      resetToken
    );

    if (isMatch) {
      matchedRecord = record;
      break;
    }
  }

  if (!matchedRecord) {
    throw new Error("Invalid or expired reset token");
  }

  const newPasswordHash = await argon2.hash(newPassword, {
    type: argon2.argon2id,
  });

  await prisma.$transaction(async (tx) => {
    // Cập nhật mật khẩu
    await tx.user.update({
      where: {
        id: matchedRecord.userId,
      },
      data: {
        passwordHash: newPasswordHash,
      },
    });

    // Thu hồi toàn bộ Refresh Token
    await tx.refreshSession.updateMany({
      where: {
        userId: matchedRecord.userId,
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
      },
    });

    // Xóa quyền sử dụng Reset Token
    await tx.passwordResetOtp.update({
      where: {
        id: matchedRecord.id,
      },
      data: {
        resetTokenHash: null,
        resetTokenExpiresAt: null,
      },
    });
  });

  return {
    message: "Password reset successfully",
  };
};

const resendVerificationOtp = async ({ email }) => {
  const normalizedEmail = email.trim().toLowerCase();

  const user = await authRepository.findUserByEmail(normalizedEmail);

  if (!user) {
    throw new Error("Unable to resend verification OTP");
  }

  if (user.isVerified) {
    throw new Error("Email is already verified");
  }

  // Vô hiệu hóa OTP cũ
  await authRepository.invalidateActiveEmailVerificationOtps(user.id);

  // Tạo OTP mới gồm 6 chữ số
  const otp = crypto
    .randomInt(0, 1000000)
    .toString()
    .padStart(6, "0");

  // Hash OTP trước khi lưu vào database
  const otpHash = await argon2.hash(otp, {
    type: argon2.argon2id,
  });

  const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

  await authRepository.createEmailVerificationOtp({
    userId: user.id,
    otpHash,
    expiresAt,
  });

  // Gửi OTP qua email
  await emailService.sendEmailVerificationOtp(
    normalizedEmail,
    otp
  );

  return {
    email: normalizedEmail,
    message: "Verification OTP sent successfully",
  };
};

const resendPasswordResetOtp = async ({ email }) => {
  const normalizedEmail = email.trim().toLowerCase();

  const user = await authRepository.findUserByEmail(normalizedEmail);

  // Không tiết lộ email có tồn tại hay không
  if (!user) {
    return {
      message: "If the email exists, an OTP has been sent.",
    };
  }

  // Vô hiệu hóa OTP cũ
  await authRepository.invalidateActivePasswordResetOtps(user.id);

  // Tạo OTP mới
  const otp = crypto
    .randomInt(0, 1000000)
    .toString()
    .padStart(6, "0");

  // Hash OTP
  const otpHash = await argon2.hash(otp, {
    type: argon2.argon2id,
  });

  // OTP hết hạn sau 5 phút
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

  // Lưu OTP mới
  await authRepository.createPasswordResetOtp({
    userId: user.id,
    otpHash,
    expiresAt,
  });

  // Gửi email
  await emailService.sendPasswordResetOtp(
    normalizedEmail,
    otp
  );

  return {
    message: "If the email exists, an OTP has been sent.",
  };
};
module.exports = {
  register,
  login,
  refreshTokens,
  logout,
  logoutAllDevices,
  forgotPassword,
  verifyResetOtp,
  resetPassword,
  verifyEmail,
  resendVerificationOtp,
  resendPasswordResetOtp,
};