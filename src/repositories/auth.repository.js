const prisma = require("../config/prisma");

const findUserByEmail = async (email) => {
  return prisma.user.findUnique({
    where: { email },
  });
};


// Tạo refresh session
const createRefreshSession = async (data) => {
  return prisma.refreshSession.create({
    data,
  });
};

// Tìm user theo ID
const findUserById = async (id) => {
  return prisma.user.findUnique({
    where: {
      id,
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isVerified: true,
      createdAt: true,
      updatedAt: true,
    },
  });
};

// Tạo người dùng
const createUser = async (data) => {
  return prisma.user.create({
    data,
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isVerified: true,
      createdAt: true,
    },
  });
};


// Tìm các Refresh Session còn hiệu lực
const findActiveRefreshSessions = async (userId, db = prisma) => {
  return db.refreshSession.findMany({
    where: {
      userId,
      revokedAt: null,
      expiresAt: {
        gt: new Date(),
      },
    },
  });
};

// Thu hồi một Refresh Session
const revokeRefreshSession = async (id, db = prisma) => {
  return db.refreshSession.update({
    where: { id },
    data: {
      revokedAt: new Date(),
    },
  });
};
const revokeAllRefreshSessions = async (userId) => {
  return prisma.refreshSession.updateMany({
    where: {
      userId,
      revokedAt: null,
    },
    data: {
      revokedAt: new Date(),
    },
  });
};


// Vô hiệu hóa các OTP cũ chưa sử dụng
const invalidateActivePasswordResetOtps = async (userId, db = prisma) => {
  return db.passwordResetOtp.updateMany({
    where: {
      userId,
      usedAt: null,
    },
    data: {
      usedAt: new Date(),
    },
  });
};

// Tạo Password Reset OTP
const createPasswordResetOtp = async (data, db = prisma) => {
  return db.passwordResetOtp.create({
    data,
  });
};
const findActivePasswordResetOtp = async (userId, db = prisma) => {
  return db.passwordResetOtp.findFirst({
    where: {
      userId,
      usedAt: null,
      expiresAt: {
        gt: new Date(),
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });
};

const updatePasswordResetOtp = async (id, data, db = prisma) => {
  return db.passwordResetOtp.update({
    where: { id },
    data,
  });
};

const findPasswordResetOtpById = async (id, db = prisma) => {
  return db.passwordResetOtp.findUnique({
    where: { id },
  });
};

const findPasswordResetOtpByResetToken = async (resetTokenHash, db = prisma) => {
  return db.passwordResetOtp.findFirst({
    where: {
      resetTokenHash,
      usedAt: {
        not: null,
      },
      resetTokenExpiresAt: {
        gt: new Date(),
      },
    },
  });
};

// Tạo OTP xác minh email
const createEmailVerificationOtp = async (data, db = prisma) => {
  return db.emailVerificationOtp.create({
    data,
  });
};

// Tìm OTP còn hiệu lực của User
const findActiveEmailVerificationOtp = async (userId, db = prisma) => {
  return db.emailVerificationOtp.findFirst({
    where: {
      userId,
      usedAt: null,
      expiresAt: {
        gt: new Date(),
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });
};

// Cập nhật OTP
const updateEmailVerificationOtp = async (id, data, db = prisma) => {
  return db.emailVerificationOtp.update({
    where: { id },
    data,
  });
};
const invalidateActiveEmailVerificationOtps = async (
  userId,
  db = prisma
) => {
  return db.emailVerificationOtp.updateMany({
    where: {
      userId,
      usedAt: null,
    },
    data: {
      usedAt: new Date(),
    },
  });
};
module.exports = {
  findUserByEmail,
  createUser,
  createRefreshSession,
  findUserById,
  createUser,
  findActiveRefreshSessions,
  revokeRefreshSession,
  revokeAllRefreshSessions,
  invalidateActivePasswordResetOtps,
  createPasswordResetOtp,
   findActivePasswordResetOtp,
  updatePasswordResetOtp,
  findPasswordResetOtpById,
  findPasswordResetOtpByResetToken,
 createEmailVerificationOtp,
findActiveEmailVerificationOtp,
updateEmailVerificationOtp,
invalidateActiveEmailVerificationOtps,
};