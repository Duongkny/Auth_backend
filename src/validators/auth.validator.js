const { z } = require("zod");

const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must contain at least 2 characters")
    .max(100, "Name is too long"),

  email: z
    .string()
    .trim()
    .email("Invalid email format")
    .max(191, "Email is too long"),

  password: z
    .string()
    .min(8, "Password must contain at least 8 characters")
    .max(128, "Password is too long"),
});
const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Invalid email format"),

  password: z
    .string()
    .min(1, "Password is required"),
});
const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1, "Refresh token is required"),
});

const forgotPasswordSchema = z.object({
  email: z.string()
    .trim()
    .email("Invalid email format")
    .max(191, "Email is too long"),
});
const verifyResetOtpSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Invalid email format")
    .max(191),

  otp: z
    .string()
    .length(6, "OTP must contain exactly 6 digits")
    .regex(/^\d{6}$/, "OTP must contain only digits"),
});

const resetPasswordSchema = z.object({
  resetToken: z.string().min(1, "Reset token is required"),

  newPassword: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password is too long"),
});
const verifyEmailSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Invalid email format")
    .max(191),

  otp: z
    .string()
    .length(6, "OTP must contain exactly 6 digits")
    .regex(/^\d{6}$/, "OTP must contain only digits"),
});

const resendVerificationOtpSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Invalid email format")
    .max(191),
});
const resendPasswordResetOtpSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Invalid email format")
    .max(191),
});
module.exports = {
  registerSchema,
  loginSchema,
  refreshTokenSchema,
  forgotPasswordSchema,
  verifyResetOtpSchema,
  verifyResetOtpSchema,
  resetPasswordSchema,
  verifyEmailSchema,
  resendVerificationOtpSchema,
  resendPasswordResetOtpSchema,
};