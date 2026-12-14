import nodemailer from "nodemailer";
import getEnv from "../getEnv";
<<<<<<< HEAD

export async function sendEmail(to: string, subject: string, html: string): Promise<void> {
  const host = getEnv.SMTP_HOST;
  const port = Number(getEnv.SMTP_PORT);
  const user = getEnv.SMTP_USER;
  const pass = getEnv.SMTP_PASS;
  const from = getEnv.EMAIL_FROM;
  if (!host || !user || !pass || !from || !Number.isInteger(port) || port < 1 || port > 65_535) {
    throw new Error("Invalid SMTP configuration");
=======
export async function sendEmail(to: string, subject: string, html: string) {
  const host: String = getEnv.SMTP_HOST;
  const port: Number = Number(getEnv.SMTP_PORT);
  const pass: String = getEnv.SMTP_PASS;
  const user: String = getEnv.SMTP_USER;
  const from: String = getEnv.EMAIL_FROM;
  if (!host || !pass || !user) {
    console.log("Email env are not available");
    return;
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
  }
  const transporter = nodemailer.createTransport({
    host,
    port,
<<<<<<< HEAD
    secure: port === 465,
    auth: { user, pass },
  });
  await transporter.sendMail({ from, to, subject, html });
=======
    secure: false,
    auth: {
      user,
      pass,
    },
  });
  transporter.sendMail({
    from,
    to,
    subject,
    html,
  });
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
}
