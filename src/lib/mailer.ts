import nodemailer from 'nodemailer';
import { getAllSettings } from './settings';

export async function getTransporter() {
  const settings = await getAllSettings();
  if (!settings.smtpHost || !settings.smtpUser || !settings.smtpPass) {
    return null;
  }

  const port = parseInt(settings.smtpPort, 10) || 465;
  const isSecure = port === 465;

  const transporter = nodemailer.createTransport({
    host: settings.smtpHost,
    port: port,
    secure: isSecure,
    auth: {
      user: settings.smtpUser,
      pass: settings.smtpPass,
    },
    tls: {
      rejectUnauthorized: false,
    },
  });

  return { transporter, settings };
}

export async function testSmtpConnection(): Promise<{ success: boolean; message: string }> {
  try {
    const config = await getTransporter();
    if (!config) {
      return { success: false, message: 'SMTP settings are incomplete (host, user or password missing).' };
    }
    await config.transporter.verify();
    return { success: true, message: 'SMTP Connection established successfully!' };
  } catch (error: any) {
    return { success: false, message: error?.message || 'SMTP Connection failed' };
  }
}

export async function sendInquiryNotification(inquiry: {
  name: string;
  email: string;
  phone?: string | null;
  country?: string | null;
  company?: string | null;
  productName?: string | null;
  message: string;
}) {
  const config = await getTransporter();
  if (!config) {
    console.warn('[Mailer] SMTP not configured. Skipped sending inquiry email.');
    return false;
  }

  const { transporter, settings } = config;
  const receiver = settings.inquiryReceiverEmail || settings.smtpFrom;

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px; background-color: #ffffff;">
      <div style="background-color: #0f172a; color: #ffffff; padding: 15px; border-radius: 6px 6px 0 0;">
        <h2 style="margin: 0; font-size: 20px;">🚨 New RFQ / Inquiry Received - ArmorTherm</h2>
      </div>
      <div style="padding: 20px 10px;">
        <p style="font-size: 15px; color: #334155;">A prospective buyer has just submitted an inquiry on your website.</p>
        <table style="width: 100%; border-collapse: collapse; margin-top: 15px;">
          <tr style="border-bottom: 1px solid #f1f5f9;">
            <td style="padding: 10px; font-weight: bold; color: #64748b; width: 35%;">Client Name:</td>
            <td style="padding: 10px; color: #0f172a; font-weight: bold;">${inquiry.name}</td>
          </tr>
          <tr style="border-bottom: 1px solid #f1f5f9;">
            <td style="padding: 10px; font-weight: bold; color: #64748b;">Email Address:</td>
            <td style="padding: 10px; color: #0284c7;"><a href="mailto:${inquiry.email}">${inquiry.email}</a></td>
          </tr>
          <tr style="border-bottom: 1px solid #f1f5f9;">
            <td style="padding: 10px; font-weight: bold; color: #64748b;">Phone / WhatsApp:</td>
            <td style="padding: 10px; color: #0f172a;">${inquiry.phone || 'N/A'}</td>
          </tr>
          <tr style="border-bottom: 1px solid #f1f5f9;">
            <td style="padding: 10px; font-weight: bold; color: #64748b;">Company & Country:</td>
            <td style="padding: 10px; color: #0f172a;">${inquiry.company || 'N/A'} (${inquiry.country || 'Global'})</td>
          </tr>
          <tr style="border-bottom: 1px solid #f1f5f9;">
            <td style="padding: 10px; font-weight: bold; color: #64748b;">Interested Product:</td>
            <td style="padding: 10px; color: #ff5a1f; font-weight: bold;">${inquiry.productName || 'General Inquiry'}</td>
          </tr>
        </table>
        <div style="margin-top: 20px; background-color: #f8fafc; padding: 15px; border-left: 4px solid #0284c7; border-radius: 4px;">
          <p style="margin: 0 0 8px 0; font-weight: bold; color: #334155;">Requirements & Message:</p>
          <p style="margin: 0; color: #475569; white-space: pre-wrap;">${inquiry.message}</p>
        </div>
      </div>
      <div style="border-top: 1px solid #e2e8f0; padding-top: 15px; font-size: 12px; color: #94a3b8; text-align: center;">
        Sent automatically by ArmorTherm Intelligent Trade Portal
      </div>
    </div>
  `;

  try {
    await transporter.sendMail({
      from: `"${settings.companyName}" <${settings.smtpFrom}>`,
      to: receiver,
      subject: `[New RFQ] ${inquiry.productName ? `${inquiry.productName} - ` : ''}${inquiry.name} (${inquiry.country || 'Global'})`,
      html,
    });
    return true;
  } catch (error) {
    console.error('[Mailer] Failed to send inquiry notification:', error);
    return false;
  }
}

export async function sendAutoReplyToClient(inquiry: { name: string; email: string }) {
  const config = await getTransporter();
  if (!config) return false;

  const { transporter, settings } = config;

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 25px; border: 1px solid #e2e8f0; border-radius: 8px; background-color: #ffffff;">
      <h2 style="color: #0f172a; margin-top: 0;">Thank You for Contacting ${settings.companyName}</h2>
      <p style="color: #334155; line-height: 1.6;">Dear ${inquiry.name},</p>
      <p style="color: #334155; line-height: 1.6;">We have successfully received your inquiry regarding our thermal insulation and energy-saving systems. Our engineering and international sales team is reviewing your specifications and will respond with a customized technical proposal and quotation within <strong>24 business hours</strong>.</p>
      <div style="background-color: #f8fafc; border-radius: 6px; padding: 15px; margin: 20px 0; border: 1px dashed #cbd5e1;">
        <p style="margin: 0 0 5px 0; font-weight: bold; color: #0f172a;">Need Urgent Support?</p>
        <p style="margin: 0; color: #64748b; font-size: 14px;">WhatsApp / Direct Hotline: <strong>${settings.whatsapp || settings.companyPhone}</strong></p>
        <p style="margin: 4px 0 0 0; color: #64748b; font-size: 14px;">Email: <strong>${settings.companyEmail}</strong></p>
      </div>
      <p style="color: #334155; line-height: 1.6;">Best regards,<br><strong>ArmorTherm International Sales Team</strong><br>${settings.companyTagline}</p>
    </div>
  `;

  try {
    await transporter.sendMail({
      from: `"${settings.companyName}" <${settings.smtpFrom}>`,
      to: inquiry.email,
      subject: `Thank you for your inquiry - ${settings.companyName}`,
      html,
    });
    return true;
  } catch (error) {
    console.error('[Mailer] Failed to send auto reply to client:', error);
    return false;
  }
}
