
const express = require("express");

const authController = require("../controllers/auth.controller");
const authenticate = require("../middlewares/authenticate");

const router = express.Router();

// =====================================================
// AUTHENTICATION
// =====================================================

/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     summary: Register a new account
 *     description: Create a new user account and send an email verification OTP.
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - email
 *               - password
 *             properties:
 *               name:
 *                 type: string
 *                 example: Nguyen Van A
 *               email:
 *                 type: string
 *                 format: email
 *                 example: example@gmail.com
 *               password:
 *                 type: string
 *                 format: password
 *                 example: Password123
 *     responses:
 *       201:
 *         description: Account registered successfully
 *       400:
 *         description: Invalid input data
 *       409:
 *         description: Email already exists
 *       500:
 *         description: Internal server error
 */
router.post("/register", authController.register);

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: Login to an account
 *     description: Authenticate a user and receive access and refresh tokens.
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: example@gmail.com
 *               password:
 *                 type: string
 *                 format: password
 *                 example: Password123
 *     responses:
 *       200:
 *         description: Login successful
 *       400:
 *         description: Invalid input data
 *       401:
 *         description: Invalid email or password
 *       500:
 *         description: Internal server error
 */
router.post("/login", authController.login);

/**
 * @swagger
 * /api/auth/me:
 *   get:
 *     summary: Get current user information
 *     description: Retrieve information about the currently authenticated user.
 *     tags: [Authentication]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: User information retrieved successfully
 *       401:
 *         description: Missing or invalid access token
 *       404:
 *         description: User not found
 *       500:
 *         description: Internal server error
 */
router.get("/me", authenticate, authController.getMe);

/**
 * @swagger
 * /api/auth/refresh:
 *   post:
 *     summary: Refresh access token
 *     description: Generate a new access token and refresh token using the current refresh token.
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - refreshToken
 *             properties:
 *               refreshToken:
 *                 type: string
 *                 example: your-refresh-token
 *     responses:
 *       200:
 *         description: Tokens refreshed successfully
 *       400:
 *         description: Invalid request
 *       401:
 *         description: Invalid, expired or revoked refresh token
 *       500:
 *         description: Internal server error
 */
router.post("/refresh", authController.refresh);

/**
 * @swagger
 * /api/auth/logout:
 *   post:
 *     summary: Logout from current session
 *     description: Revoke the refresh token associated with the current session.
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - refreshToken
 *             properties:
 *               refreshToken:
 *                 type: string
 *                 example: your-refresh-token
 *     responses:
 *       200:
 *         description: Logged out successfully
 *       400:
 *         description: Invalid request
 *       401:
 *         description: Invalid or unauthorized refresh token
 *       500:
 *         description: Internal server error
 */
router.post("/logout", authController.logout);

/**
 * @swagger
 * /api/auth/logout-all:
 *   post:
 *     summary: Logout from all devices
 *     description: Revoke all refresh sessions belonging to the authenticated user.
 *     tags: [Authentication]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Logged out from all devices successfully
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Internal server error
 */
router.post(
  "/logout-all",
  authenticate,
  authController.logoutAllDevices
);

// =====================================================
// PASSWORD RESET
// =====================================================

/**
 * @swagger
 * /api/auth/forgot-password:
 *   post:
 *     summary: Request password reset OTP
 *     description: Send a password reset OTP to the user's email address.
 *     tags: [Password Reset]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: example@gmail.com
 *     responses:
 *       200:
 *         description: Request processed. An OTP is sent if the email exists.
 *       400:
 *         description: Invalid email
 *       500:
 *         description: Internal server error
 */
router.post(
  "/forgot-password",
  authController.forgotPassword
);

/**
 * @swagger
 * /api/auth/verify-reset-otp:
 *   post:
 *     summary: Verify password reset OTP
 *     description: Verify the OTP and issue a password reset token.
 *     tags: [Password Reset]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - otp
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: example@gmail.com
 *               otp:
 *                 type: string
 *                 example: "123456"
 *     responses:
 *       200:
 *         description: OTP verified and reset token issued
 *       400:
 *         description: Invalid request or OTP
 *       401:
 *         description: OTP expired or verification failed
 *       500:
 *         description: Internal server error
 */
router.post(
  "/verify-reset-otp",
  authController.verifyResetOtp
);

/**
 * @swagger
 * /api/auth/reset-password:
 *   post:
 *     summary: Reset account password
 *     description: Set a new password using a valid password reset token.
 *     tags: [Password Reset]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - resetToken
 *               - newPassword
 *             properties:
 *               resetToken:
 *                 type: string
 *                 example: your-reset-token
 *               newPassword:
 *                 type: string
 *                 format: password
 *                 example: NewPassword123
 *     responses:
 *       200:
 *         description: Password reset successfully
 *       400:
 *         description: Invalid input data
 *       401:
 *         description: Invalid or expired reset token
 *       500:
 *         description: Internal server error
 */
router.post(
  "/reset-password",
  authController.resetPassword
);

/**
 * @swagger
 * /api/auth/resend-password-reset-otp:
 *   post:
 *     summary: Resend password reset OTP
 *     description: Generate and send a new password reset OTP.
 *     tags: [Password Reset]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: example@gmail.com
 *     responses:
 *       200:
 *         description: Password reset OTP resend request processed
 *       400:
 *         description: Invalid input data
 *       500:
 *         description: Internal server error
 */
router.post(
  "/resend-password-reset-otp",
  authController.resendPasswordResetOtp
);

// =====================================================
// EMAIL VERIFICATION
// =====================================================

/**
 * @swagger
 * /api/auth/verify-email:
 *   post:
 *     summary: Verify email address
 *     description: Verify the user's email address using the OTP sent by email.
 *     tags: [Email Verification]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - otp
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: example@gmail.com
 *               otp:
 *                 type: string
 *                 example: "123456"
 *     responses:
 *       200:
 *         description: Email verified successfully
 *       400:
 *         description: Invalid or expired OTP
 *       409:
 *         description: Email already verified
 *       500:
 *         description: Internal server error
 */
router.post(
  "/verify-email",
  authController.verifyEmail
);

/**
 * @swagger
 * /api/auth/resend-verification-otp:
 *   post:
 *     summary: Resend email verification OTP
 *     description: Generate and send a new email verification OTP.
 *     tags: [Email Verification]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: example@gmail.com
 *     responses:
 *       200:
 *         description: Verification OTP resend request processed
 *       400:
 *         description: Invalid input data
 *       409:
 *         description: Email already verified
 *       500:
 *         description: Internal server error
 */
router.post(
  "/resend-verification-otp",
  authController.resendVerificationOtp
);

module.exports = router;
