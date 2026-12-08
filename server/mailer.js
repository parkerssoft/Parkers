import nodemailer from 'nodemailer'
import { config } from './config.js'
import { escapeHtml } from './util.js'

const enabled = Boolean(config.mail.user && config.mail.pass)

const transporter = enabled
  ? nodemailer.createTransport({
      host: config.mail.host,
      port: config.mail.port,
      secure: config.mail.secure,
      auth: { user: config.mail.user, pass: config.mail.pass },
    })
  : null

export const mailEnabled = enabled

const LABELS = {
  name: 'Name',
  phone: 'Mobile',
  email: 'Email',
  product: 'Interested in',
  city: 'City',
  amount: 'Amount',
  message: 'Message',
  source: 'Form',
  page: 'Page',
  utm_source: 'UTM source',
  utm_medium: 'UTM medium',
  utm_campaign: 'UTM campaign',
}

/** Emails a new lead to the notification inbox. Returns 'sent' | 'skipped'; throws on SMTP failure. */
export async function sendLeadNotification(lead) {
  if (!enabled) return 'skipped'
  const rows = Object.entries(LABELS)
    .filter(([key]) => lead[key])
    .map(([key, label]) => `<tr><td style="padding:8px 12px;color:#64748B;font-size:13px;white-space:nowrap">${label}</td><td style="padding:8px 12px;color:#031C45;font-size:14px;font-weight:600">${escapeHtml(lead[key])}</td></tr>`)
    .join('')
  const adminUrl = `${config.siteUrl}/admin/leads/${lead.id}`

  await transporter.sendMail({
    from: { name: config.mail.fromName, address: config.mail.from },
    to: config.mail.notifyTo,
    subject: `New enquiry: ${lead.product || "General"} · ${lead.name || "(no name)"} · +91 ${lead.phone}${lead.city ? ` (${lead.city})` : ""}`,
    text: Object.entries(LABELS).filter(([k]) => lead[k]).map(([k, l]) => `${l}: ${lead[k]}`).join('\n') + `\n\nOpen in admin: ${adminUrl}`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;border:1px solid #E2E8F0;border-radius:12px;overflow:hidden">
        <div style="background:#031C45;padding:18px 20px;border-bottom:3px solid #D4AF37">
          <div style="color:#DFB75A;font-size:11px;font-weight:700;letter-spacing:1.5px">NEW WEBSITE ENQUIRY</div>
          <div style="color:#fff;font-size:18px;font-weight:700;margin-top:4px">${escapeHtml(lead.name || "(no name)")} · ${escapeHtml(lead.product || "General enquiry")}</div>
        </div>
        <table style="width:100%;border-collapse:collapse">${rows}</table>
        <div style="padding:16px 20px">
          <a href="${adminUrl}" style="display:inline-block;background:#C8A65A;color:#031C45;text-decoration:none;font-weight:700;padding:10px 18px;border-radius:8px">Open in admin portal</a>
          <a href="tel:+91${escapeHtml(lead.phone)}" style="display:inline-block;margin-left:8px;color:#1764D2;font-weight:700;padding:10px 6px;text-decoration:none">Call +91 ${escapeHtml(lead.phone)}</a>
        </div>
      </div>`,
  })
  return 'sent'
}

export async function verifyMailer() {
  if (!enabled) return { ok: false, reason: 'SMTP_USER / SMTP_PASS not set' }
  await transporter.verify()
  return { ok: true }
}
