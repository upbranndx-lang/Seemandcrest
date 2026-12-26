import nodemailer from 'nodemailer';

const NOTIFY_EMAIL = String(process.env.NOTIFY_EMAIL || 'faheemhuzaifa93@gmail.com').trim();
const STORE_EMAIL = 'seamandcrest@gmail.com';
const STORE_FROM = `Seam & Crest <${STORE_EMAIL}>`;

const smtpReady = () => Boolean(
  String(process.env.SMTP_HOST || '').trim()
  && String(process.env.SMTP_USER || '').trim()
  && String(process.env.SMTP_PASS || '').trim(),
);

export const mailConfigured = smtpReady;

function transport() {
  const port = Number(process.env.SMTP_PORT || 587);
  return nodemailer.createTransport({
    host: String(process.env.SMTP_HOST).trim(),
    port,
    secure: port === 465,
    auth: {
      user: String(process.env.SMTP_USER).trim(),
      pass: String(process.env.SMTP_PASS),
    },
  });
}

async function sendMail({ to, subject, text, replyTo }) {
  if (!smtpReady()) {
    console.error('Mail not sent: SMTP is not configured');
    return false;
  }
  try {
    await transport().sendMail({
      from: STORE_FROM,
      to,
      subject,
      text,
      replyTo: replyTo || STORE_EMAIL,
    });
    return true;
  } catch (error) {
    console.error('Mail not sent', error?.message || error);
    return false;
  }
}

export async function notify(subject, text) {
  return sendMail({ to: NOTIFY_EMAIL, subject, text });
}

export async function mailCustomer(to, subject, text) {
  const email = String(to || '').trim();
  if (!email) return false;
  return sendMail({ to: email, subject, text, replyTo: STORE_EMAIL });
}
