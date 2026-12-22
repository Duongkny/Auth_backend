
require("dotenv").config();

const { Resend } = require("resend");

const resend = new Resend(process.env.RESEND_API_KEY);

async function testEmail() {
  try {
    const { data, error } = await resend.emails.send({
      from: `"Auth Backend" <${process.env.SMTP_FROM}>`,
      to: process.env.TEST_EMAIL,
      subject: "Resend Integration Test",
      text: "Congratulations! Your Node.js backend is now using Resend.",
      html: `
        <h2>Resend Integration Successful!</h2>
        <p>Your Node.js Authentication Backend can send emails using Resend.</p>
      `,
    });

    if (error) {
      console.error("Email sending failed:", error);
      return;
    }

    console.log("Email sent successfully!");
    console.log("Email ID:", data.id);
  } catch (error) {
    console.error("Test failed:", error);
  }
}

testEmail();
