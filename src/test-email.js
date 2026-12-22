require("dotenv").config();

const emailService = require("./services/email.service");

const testEmail = async () => {
  try {
    await emailService.sendPasswordResetOtp(
      process.env.SMTP_USER,
      "123456"
    );

    console.log("Email sent successfully!");
  } catch (error) {
    console.error("Email sending failed:", error);
  }
};

testEmail();