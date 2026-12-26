const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT),
  secure: process.env.SMTP_SECURE === "true",
  auth: {
    user: process.env.SMTP_EMAIL,
    pass: process.env.SMTP_PASSWORD,
  },
});

const sendEmail = async (to, subject, text) => {
  try {
    // Verify SMTP connection
    await transporter.verify();
    console.log("SMTP connection verified");

    // Send email
    const info = await transporter.sendMail({
      from: `"Krikbuzz Live" <${process.env.SMTP_EMAIL}>`,
      to,
      subject,
      text,
    });

    console.log("Email accepted:", info.accepted);
    console.log("Email rejected:", info.rejected);
    console.log("Message ID:", info.messageId);

    return info;
  } catch (error) {
    console.error("SMTP Error:", error);
    throw error;
  }
};

module.exports = sendEmail;