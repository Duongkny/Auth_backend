const authService = require("../services/auth.service");
// const { registerSchema } = require("../validators/auth.validator");
// const { loginSchema } = require("../validators/auth.validator");
// const { refreshTokenSchema } = require("../validators/auth.validator");
// const {
//   forgotPasswordSchema,
// } = require("../validators/auth.validator");

const {
  registerSchema,
  loginSchema,
  refreshTokenSchema,
  forgotPasswordSchema,
  verifyResetOtpSchema,
  resetPasswordSchema,
  verifyEmailSchema,
  resendVerificationOtpSchema,
   resendPasswordResetOtpSchema,
} = require("../validators/auth.validator");

const register = async (req, res, next) => {
  try {
    // Validate request body
    const validatedData = registerSchema.parse(req.body);

    // Gọi service xử lý đăng ký
    const user = await authService.register(validatedData);

    // Trả response
    return res.status(201).json({
      success: true,
      message: "Register successfully",
      data: {
        user,
      },
    });
  } catch (error) {
    next(error);
  }
};

const login = async (req, res, next) => {
  try {
    // Validate dữ liệu
    const validatedData = loginSchema.parse(req.body);

    // Xử lý đăng nhập
    const result = await authService.login(validatedData);

    return res.status(200).json({
      success: true,
      message: "Login successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};
const getMe = async (req, res) => {
  return res.status(200).json({
    success: true,
    message: "Get current user successfully",
    data: {
      user: req.user,
    },
  });
};

const refresh = async (req, res, next) => {
  try {
    const validatedData = refreshTokenSchema.parse(req.body);

    const result = await authService.refreshTokens(
      validatedData.refreshToken
    );

    return res.status(200).json({
      success: true,
      message: "Refresh token successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const logout = async (req, res, next) => {
  try {
    const validatedData = refreshTokenSchema.parse(req.body);

    await authService.logout(validatedData.refreshToken);

    return res.status(200).json({
      success: true,
      message: "Logout successfully",
    });
  } catch (error) {
    next(error);
  }
};

const logoutAllDevices = async (req, res, next) => {
  try {
    const result = await authService.logoutAllDevices(
      req.user.id
    );

    return res.status(200).json({
      success: true,
      message: "Logged out from all devices successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const forgotPassword = async (req, res, next) => {
  try {
    const validatedData = forgotPasswordSchema.parse(req.body);

    await authService.forgotPassword(validatedData);

    return res.status(200).json({
      success: true,
      message: "If the email exists, an OTP has been sent.",
    });
  } catch (error) {
    next(error);
  }
};

const verifyResetOtp = async (req, res, next) => {
  try {
    const validatedData = verifyResetOtpSchema.parse(req.body);

    const result = await authService.verifyResetOtp(validatedData);

    return res.status(200).json({
      success: true,
      message: "OTP verified successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};
const resetPassword = async (req, res, next) => {
  try {
    const validatedData = resetPasswordSchema.parse(req.body);

    await authService.resetPassword(validatedData);

    return res.status(200).json({
      success: true,
      message: "Password reset successfully",
    });
  } catch (error) {
    next(error);
  }
};

const verifyEmail = async (req, res, next) => {
  try {
    const validatedData = verifyEmailSchema.parse(req.body);

    const result = await authService.verifyEmail(validatedData);

    return res.status(200).json({
      success: true,
      message: "Email verified successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const resendVerificationOtp = async (req, res, next) => {
  try {
    const validatedData = resendVerificationOtpSchema.parse(req.body);

    const result = await authService.resendVerificationOtp(validatedData);

    return res.status(200).json({
      success: true,
      message: "Verification OTP sent successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};
const resendPasswordResetOtp = async (req, res, next) => {
  try {
    const validatedData = resendPasswordResetOtpSchema.parse(req.body);

    const result = await authService.resendPasswordResetOtp(
      validatedData
    );

    return res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    next(error);
  }
};
module.exports = {
  register,
  login,
  getMe,
  refresh,
  logout,
  logoutAllDevices,
  forgotPassword,
  verifyResetOtp,
  resetPassword,
  verifyEmail,
  resendVerificationOtp,
  resendPasswordResetOtp,
};