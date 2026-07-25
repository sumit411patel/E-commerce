/**
 * @file sendEmail.util.js
 * @description Email sending utility using Nodemailer SMTP credentials defined in .env
 */

const nodemailer = require("nodemailer");

/**
 * Send an email via Nodemailer SMTP
 * @param {Object} options - { email, subject, html, text }
 */
const sendEmail = async (options) => {
  const transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST || "smtp.gmail.com",
    port: parseInt(process.env.EMAIL_PORT, 10) || 587,
    secure: parseInt(process.env.EMAIL_PORT, 10) === 465, // true for 465, false for other ports
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
    tls: {
      rejectUnauthorized: false, // Prevents self-signed cert issues in dev
    },
  });

  const mailOptions = {
    from: `ShopMart Marketplace <${process.env.EMAIL_FROM || process.env.EMAIL_USER}>`,
    to: options.email,
    subject: options.subject,
    text: options.text || "",
    html: options.html,
  };

  return await transporter.sendMail(mailOptions);
};

module.exports = sendEmail;
