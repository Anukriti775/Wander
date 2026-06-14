const nodemailer = require("nodemailer");

const sendEmail = async (options) => {
  let transporter;

  // Check if SMTP configurations exist in .env
  if (process.env.SMTP_HOST && process.env.SMTP_PORT && process.env.SMTP_USER) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT, 10),
      secure: process.env.SMTP_SECURE === "true", // true for 465, false for other ports
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  } else {
    // Local/Development fallback: Use Ethereal to capture sent emails
    try {
      const testAccount = await nodemailer.createTestAccount();
      transporter = nodemailer.createTransport({
        host: "smtp.ethereal.email",
        port: 587,
        secure: false,
        auth: {
          user: testAccount.user,
          pass: testAccount.pass,
        },
      });
    } catch (err) {
      console.warn("Ethereal test account creation failed, printing email text to console instead.");
      console.log(`\n=== EMAIL OUTBOX ===\nTo: ${options.to}\nSubject: ${options.subject}\nBody:\n${options.text}\n====================\n`);
      return;
    }
  }

  const mailOptions = {
    from: process.env.FROM_EMAIL || `"WanderTales" <no-reply@wandertales.com>`,
    to: options.to,
    subject: options.subject,
    text: options.text,
    html: options.html,
  };

  const info = await transporter.sendMail(mailOptions);

  // If using Ethereal, print out a clickable URL where the sent email can be viewed
  if (info && info.messageId) {
    const previewUrl = nodemailer.getTestMessageUrl(info);
    if (previewUrl) {
      console.log(`\n=== EMAIL SENT (ETHEREAL PREVIEW LINK) ===\nView sent email here: ${previewUrl}\n==========================================\n`);
    }
  }
};

module.exports = sendEmail;
