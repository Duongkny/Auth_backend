
const { Resend } = require("resend");

const resend = new Resend(process.env.RESEND_API_KEY);

const sendEmail = async ({ email, subject, text, html }) => {
  console.log("Resend sender:", process.env.SMTP_FROM);
  const { data, error } = await resend.emails.send({
    from: `"Auth Backend" <${process.env.SMTP_FROM}>`,
    to: email,
    subject,
    text,
    html,
  });

  if (error) {
    console.error("Resend email error:", error);
    throw new Error(`Failed to send email: ${error.message}`);
  }

  console.log("Email sent successfully:", data.id);

  return data;
};

const sendPasswordResetOtp = async (email, otp) => {
  return sendEmail({
    email,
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
        <h1 style="letter-spacing: 8px; color: #2563eb;">
          ${otp}
        </h1>
        <p>This OTP expires in 5 minutes.</p>
        <p>If you did not request this, please ignore this email.</p>
      </div>
    `,
  });
};

const sendEmailVerificationOtp = async (email, otp) => {
  return sendEmail({
    email,
    subject: "Email Verification OTP",
    text: `Your email verification OTP is ${otp}. It expires in 5 minutes.`,
    html: `
      <div style="
        font-family: Arial, sans-serif;
        max-width: 500px;
        margin: auto;
        padding: 24px;
        border: 1px solid #eeeeee;
        border-radius: 12px;
      ">
        <h2>Email Verification</h2>
        <p>Thank you for registering!</p>
        <p>Your email verification code is:</p>
        <h1 style="letter-spacing: 8px; color: #2563eb;">
          ${otp}
        </h1>
        <p>This OTP expires in 5 minutes.</p>
        <p>If you did not create this account, please ignore this email.</p>
      </div>
    `,
  });
};

module.exports = {
  sendPasswordResetOtp,
  sendEmailVerificationOtp,
};
