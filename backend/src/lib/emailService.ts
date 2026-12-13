import nodemailer from 'nodemailer';
import { prisma } from './prisma';

interface SendEmailOptions {
  to: string;
  subject: string;
  text: string;
  html: string;
  type: string;
}

function getTransporter() {
  const host = process.env.SMTP_HOST?.trim();
  if (!host) return null;
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();
  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: user && pass ? { user, pass } : undefined,
  });
}

export async function sendEmail(opts: SendEmailOptions): Promise<void> {
  const from =
    process.env.SMTP_FROM?.trim() || 'Himalaya Keshiki <dispatch@himalayakeshiki.com>';
  const transporter = getTransporter();
  let status: 'SENT' | 'LOGGED' | 'FAILED' = 'LOGGED';
  let errorMsg: string | undefined;

  if (transporter) {
    try {
      await transporter.sendMail({
        from,
        to: opts.to,
        subject: opts.subject,
        text: opts.text,
        html: opts.html,
      });
      status = 'SENT';
    } catch (err) {
      status = 'FAILED';
      errorMsg = err instanceof Error ? err.message : 'SMTP send failed';
      console.error(`[EmailService] Failed sending ${opts.type} to ${opts.to}:`, err);
    }
  } else {
    console.log(
      `[EmailService:DEV-LOG] type=${opts.type} to=${opts.to} subject="${opts.subject}"\n${opts.text}`,
    );
  }

  try {
    await prisma.emailNotificationLog.create({
      data: {
        recipient: opts.to,
        subject: opts.subject,
        type: opts.type,
        status,
        error: errorMsg ?? null,
        bodyPreview: opts.text.slice(0, 600),
      },
    });
  } catch (dbErr) {
    console.error('[EmailService] Failed writing EmailNotificationLog:', dbErr);
  }
}

export async function sendBookingConfirmationEmail(params: {
  guestEmail: string;
  guestName: string;
  referenceCode: string;
  expeditionTitle: string;
  departureDate: string;
  groupSize: string;
  currency: string;
  totalAmount: number;
}): Promise<void> {
  if (!params.guestEmail || !params.guestEmail.includes('@')) return;
  const formattedTotal =
    params.currency === 'JPY'
      ? `¥${params.totalAmount.toLocaleString()}`
      : `$${params.totalAmount.toLocaleString()}`;
  const subject = `[${params.referenceCode}] Expedition Inquiry Received — ${params.expeditionTitle}`;
  const text = [
    `Namaste ${params.guestName},`,
    '',
    `Thank you for your expedition inquiry with Himalaya Keshiki (ヒマラヤ景色), Thamel, Kathmandu.`,
    `Reference Code: ${params.referenceCode}`,
    `Expedition: ${params.expeditionTitle}`,
    `Departure: ${params.departureDate}`,
    `Group Size: ${params.groupSize}`,
    `Estimated Total: ${formattedTotal}`,
    '',
    'Our NMA-certified Sherpa Operations Desk will review permit availability and reply within 24 hours.',
  ].join('\n');
  const html = `
    <div style="font-family:sans-serif;max-width:600px;margin:0 auto;color:#0F1B2E">
      <h2 style="color:#D9381E;margin-bottom:4px">Himalaya Keshiki · ヒマラヤ景色</h2>
      <p style="color:#64748B;margin-top:0">Thamel Marg, Kathmandu · Expedition Dispatch</p>
      <p>Namaste <strong>${params.guestName}</strong>,</p>
      <p>Your expedition inquiry has been logged with our Kathmandu operations desk.</p>
      <div style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;padding:16px;margin:16px 0">
        <div><strong>Reference Code:</strong> ${params.referenceCode}</div>
        <div><strong>Expedition:</strong> ${params.expeditionTitle}</div>
        <div><strong>Departure:</strong> ${params.departureDate}</div>
        <div><strong>Group Size:</strong> ${params.groupSize}</div>
        <div><strong>Estimated Total:</strong> ${formattedTotal}</div>
      </div>
      <p>We will confirm Lukla/regional flight seats and teahouse reservations within 24 hours.</p>
    </div>
  `;
  await sendEmail({
    to: params.guestEmail,
    subject,
    text,
    html,
    type: 'BOOKING_CONFIRMATION',
  });
}

export async function sendDispatchNewInquiryEmail(params: {
  referenceCode: string;
  expeditionTitle: string;
  guestName: string;
  guestEmail: string;
  departureDate: string;
  groupSize: string;
}): Promise<void> {
  const notifyTo =
    process.env.DISPATCH_NOTIFY_EMAIL?.trim() || 'dispatch@himalayakeshiki.com';
  const subject = `[DISPATCH ALERT] New Booking ${params.referenceCode} — ${params.expeditionTitle}`;
  const text = [
    `New booking inquiry received:`,
    `Reference: ${params.referenceCode}`,
    `Expedition: ${params.expeditionTitle}`,
    `Guest: ${params.guestName} (${params.guestEmail})`,
    `Departure: ${params.departureDate} | Group: ${params.groupSize}`,
  ].join('\n');
  await sendEmail({
    to: notifyTo,
    subject,
    text,
    html: `<pre style="font-family:sans-serif">${text}</pre>`,
    type: 'DISPATCH_INQUIRY_ALERT',
  });
}

export async function sendBookingStatusUpdateEmail(params: {
  guestEmail: string;
  guestName: string;
  referenceCode: string;
  expeditionTitle: string;
  status: string;
}): Promise<void> {
  if (!params.guestEmail || !params.guestEmail.includes('@')) return;
  const subject = `[${params.referenceCode}] Expedition Status Updated: ${params.status}`;
  const text = [
    `Namaste ${params.guestName},`,
    '',
    `Your expedition inquiry (${params.referenceCode}) for ${params.expeditionTitle} has been updated to: ${params.status}.`,
    '',
    'Thank you for choosing Himalaya Keshiki.',
  ].join('\n');
  await sendEmail({
    to: params.guestEmail,
    subject,
    text,
    html: `<p>Namaste <strong>${params.guestName}</strong>,</p><p>Your expedition inquiry (<strong>${params.referenceCode}</strong>) for <strong>${params.expeditionTitle}</strong> is now <strong>${params.status}</strong>.</p>`,
    type: 'BOOKING_STATUS_UPDATE',
  });
}

export async function sendReviewModerationAlertEmail(params: {
  expeditionSlug: string;
  authorName: string;
  rating: number;
  quote: string;
}): Promise<void> {
  const notifyTo =
    process.env.DISPATCH_NOTIFY_EMAIL?.trim() || 'dispatch@himalayakeshiki.com';
  const subject = `[REVIEW MODERATION] ${params.rating}/5 story from ${params.authorName}`;
  const text = [
    `New trekker story awaiting moderation in /thamel-dispatch:`,
    `Author: ${params.authorName}`,
    `Expedition: ${params.expeditionSlug}`,
    `Rating: ${params.rating}/5`,
    `Quote: ${params.quote}`,
  ].join('\n');
  await sendEmail({
    to: notifyTo,
    subject,
    text,
    html: `<pre style="font-family:sans-serif">${text}</pre>`,
    type: 'REVIEW_MODERATION_ALERT',
  });
}

export async function sendNewsletterWelcomeEmail(email: string): Promise<void> {
  const subject = 'Welcome to Himalaya Keshiki Field Dispatches (ヒマラヤ景色)';
  const text = [
    'Namaste,',
    '',
    'Thank you for subscribing to Himalaya Keshiki seasonal trail reports, permit updates, and 2027 departure windows.',
    '',
    'Thamel Marg, Kathmandu · Nepal',
  ].join('\n');
  await sendEmail({
    to: email,
    subject,
    text,
    html: `<p>Namaste,</p><p>Thank you for subscribing to <strong>Himalaya Keshiki (ヒマラヤ景色)</strong> seasonal trail reports and 2027 departure windows.</p>`,
    type: 'NEWSLETTER_WELCOME',
  });
}

export async function sendOperatorPasswordResetEmail(params: {
  email: string;
  username: string;
  resetUrl: string;
}): Promise<void> {
  const subject = 'Himalaya Keshiki Dispatch — Password Reset Link (Valid 1 Hour)';
  const text = [
    `Hello ${params.username},`,
    '',
    'A password reset was requested for your Thamel Dispatch operator account.',
    `Reset Link (expires in 1 hour): ${params.resetUrl}`,
    '',
    'If you did not request this, you may safely ignore this email.',
  ].join('\n');
  await sendEmail({
    to: params.email,
    subject,
    text,
    html: `<p>Hello <strong>${params.username}</strong>,</p><p>Reset your Thamel Dispatch password (valid 1 hour):</p><p><a href="${params.resetUrl}">${params.resetUrl}</a></p>`,
    type: 'OPERATOR_PASSWORD_RESET',
  });
}
