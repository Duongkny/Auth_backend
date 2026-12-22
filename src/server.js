require("dotenv").config();

const transporter = require("./config/mail");

const app = require("./app");
const prisma = require("./config/prisma");

const PORT = process.env.PORT || 3000;

async function startServer() {
  try {
    // Kiểm tra kết nối database
    await prisma.$connect();

    console.log("MySQL connected successfully");

    await transporter.verify();
    console.log("SMTP connected successfully");

    app.listen(PORT, () => {
      console.log(`Server running at http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error);
    await prisma.$disconnect();
    process.exit(1);
  }
}

startServer();