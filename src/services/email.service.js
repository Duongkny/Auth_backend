
const transporter = require("../config/mail");

const sendPasswordResetOtp = async (email, otp) => {
  const mailOptions = {
    from: `"Auth Backend" <${process.env.SMTP_FROM}>`,
    to: email,
    subject: "Password Reset OTP",
    text: `Your password reset OTP is ${otp}. It expires in 5 minutes.`,
    html: `
      <div style="
        font-family: Arial, sans-serif;
        max-width: 500px;
        margin: auto;
        padding: 24px;
        border: 1px solid #eeeeee;
        border-radius: 12px;
      ">
        <h2>Password Reset</h2>

        <p>You requested to reset your password.</p>

        <p>Your verification code is:</p>

        <h1 style="
          letter-spacing: 8px;
          color: #2563eb;
        ">
          ${otp}
        </h1>

        <p>This OTP expires in 5 minutes.</p>

        <p>
          If you did not request this, please ignore this email.
        </p>
      </div>
    `,
  };

  const info = await transporter.sendMail(mailOptions);

  return info;
};

const sendEmailVerificationOtp = async (email, otp) => {
  const mailOptions = {
    from: `"Auth Backend" <${process.env.SMTP_FROM}>`,
    to: email,
    subject: "Email Verification OTP",
    text: `Your email verification OTP is ${otp}. It expires in 5 minutes.`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 500px; margin: auto; padding: 24px; border: 1px solid #eeeeee; border-radius: 12px;">
        <h2>Email Verification</h2>
        <p>Thank you for registering!</p>
        <p>Your email verification code is:</p>
        <h1 style="letter-spacing: 8px; color: #2563eb;">${otp}</h1>
        <p>This OTP expires in 5 minutes.</p>
        <p>If you did not create this account, please ignore this email.</p>
      </div>
    `,
  };

  const info = await transporter.sendMail(mailOptions);
  return info;
};

module.exports = {
  sendPasswordResetOtp,
  sendEmailVerificationOtp,
};
