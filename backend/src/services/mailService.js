import nodemailer from 'nodemailer';
import { authConfig } from '../config/auth.config.js';
import { env } from '../config/env.js';
import { t } from '../i18n/messages.js';
import {
  buildBackInStockEmail,
  buildOrderConfirmationEmail,
  buildOrderStatusEmail,
} from '../templates/orderEmailTemplate.js';

let transporter;

function getTransporter() {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      pool: true,
      maxConnections: 3,
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.secure,
      auth: {
        user: env.smtp.user,
        pass: env.smtp.pass,
      },
    });
  }
  return transporter;
}

export async function sendOtpEmail({ to, otp, purpose, lang = authConfig.defaultLanguage }) {
  const minutes = authConfig.otp.expiresMinutes;

  if (!env.smtp.user || !env.smtp.pass) {
    if (env.nodeEnv !== 'production') {
      console.warn(`[DEV MAIL] SMTP not configured. ${purpose} OTP for ${to}: ${otp}`);
      return;
    }
    throw new Error('SMTP credentials are not configured');
  }

  const subjectKey = purpose === 'reset' ? 'EMAIL_RESET_OTP_SUBJECT' : 'EMAIL_LOGIN_OTP_SUBJECT';
  const introKey = purpose === 'reset' ? 'EMAIL_OTP_INTRO_RESET' : 'EMAIL_OTP_INTRO_LOGIN';

  const subject = t(lang, subjectKey);
  const intro = t(lang, introKey);
  const footer = t(lang, 'EMAIL_OTP_FOOTER', { minutes });

  await getTransporter().sendMail({
    from: env.mailFrom,
    to,
    subject,
    text: `${intro}\n\n${otp}\n\n${footer}`,
    html: `
      <div style="font-family: sans-serif; line-height: 1.5; color: #172033;">
        <p>${intro}</p>
        <p style="font-size: 28px; font-weight: 700; letter-spacing: 6px; margin: 16px 0;">${otp}</p>
        <p>${footer}</p>
      </div>
    `,
  });
}

export async function sendOrderConfirmationEmail({ to, userName, order, lang = 'en' }) {
  const { subject, html, text } = buildOrderConfirmationEmail({ order, userName, lang });

  if (!env.smtp.user || !env.smtp.pass) {
    if (env.nodeEnv !== 'production') {
      console.warn(`[DEV MAIL] Order confirmation for ${to}: ${subject}`);
      return;
    }
    return;
  }

  await getTransporter().sendMail({
    from: env.mailFrom,
    to,
    subject,
    text,
    html,
  });
}

export async function sendOrderStatusEmail({ to, userName, order, lang = 'en' }) {
  const { subject, html, text } = buildOrderStatusEmail({ order, userName, lang });

  if (!env.smtp.user || !env.smtp.pass) {
    if (env.nodeEnv !== 'production') {
      console.warn(`[DEV MAIL] Order status update for ${to}: ${subject}`);
      return;
    }
    return;
  }

  await getTransporter().sendMail({
    from: env.mailFrom,
    to,
    subject,
    text,
    html,
  });
}

export async function sendBackInStockEmail({ to, userName, product, lang = 'en' }) {
  const { subject, html, text } = buildBackInStockEmail({
    product,
    userName,
    clientOrigin: env.clientOrigin,
    lang,
  });

  if (!env.smtp.user || !env.smtp.pass) {
    if (env.nodeEnv !== 'production') {
      console.warn(`[DEV MAIL] Back in stock for ${to}: ${subject}`);
      return;
    }
    return;
  }

  await getTransporter().sendMail({
    from: env.mailFrom,
    to,
    subject,
    text,
    html,
  });
}
