import nodemailer from 'nodemailer';

// Sends email over SMTP. Works with Gmail (smtp.gmail.com + an app password),
// Amazon SES SMTP, Resend SMTP and most other providers. Set in Amplify:
//   SMTP_HOST (default smtp.gmail.com), SMTP_PORT (default 465),
//   SMTP_USER, SMTP_PASS, MAIL_FROM (default: SMTP_USER)
export function mailConfigured() {
  return !!(process.env.SMTP_USER && process.env.SMTP_PASS);
}

export async function sendMail(to: string, subject: string, text: string, html: string) {
  const port = Number(process.env.SMTP_PORT || 465);
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port,
    secure: port === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  const from = process.env.MAIL_FROM || `Wildwoodrose <${process.env.SMTP_USER}>`;
  await transport.sendMail({ from, to, subject, text, html });
}
