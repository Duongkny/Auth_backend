const jwt = require("jsonwebtoken");

const authRepository = require("../repositories/auth.repository");

const authenticate = async (req, res, next) => {
  try {
    // 1. Lấy Authorization Header
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Access token is required",
      });
    }

    // 2. Lấy token từ header
    const accessToken = authHeader.split(" ")[1];

    // 3. Xác minh chữ ký và thời hạn JWT
    let decoded;

    try {
      decoded = jwt.verify(
        accessToken,
        process.env.JWT_SECRET,
        {
          algorithms: ["HS256"],
        }
      );
    } catch (error) {
      return res.status(401).json({
        success: false,
        message:
          error.name === "TokenExpiredError"
            ? "Access token has expired"
            : "Invalid access token",
      });
    }

    // 4. Kiểm tra loại token
    if (
      decoded.type !== "access" ||
      typeof decoded.sub !== "string"
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid access token",
      });
    }

    // 5. Kiểm tra user còn tồn tại trong database
    const user = await authRepository.findUserById(decoded.sub);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User not found",
      });
    }

    // 6. Lưu thông tin user vào request
    req.user = user;

    // 7. Cho phép đi tiếp đến Controller
    next();
  } catch (error) {
    next(error);
  }
};

module.exports = authenticate;