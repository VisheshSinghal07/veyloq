// Account emails (confirm your address, reset a password) sent through your own mailbox.
import "server-only";
import nodemailer from "nodemailer";

export interface Mail {
  to: string;
  subject: string;
  heading: string;
  body: string;
  /** A button to press, or a code to type. */
  link?: { label: string; url: string };
  code?: string;
}

const escape = (value: string) =>
  value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

const html = ({ heading, body, link, code }: Mail) => `<!doctype html>
<body style="margin:0;background:#0b0a08;padding:32px 16px;font-family:Arial,Helvetica,sans-serif">
  <div style="max-width:480px;margin:0 auto;background:#14120e;border:1px solid #3a3222;padding:32px;color:#d9d3c5">
    <p style="margin:0 0 28px;color:#f5c542;font-size:18px;letter-spacing:4px">&#9670; VEYLOQ</p>
    <h1 style="margin:0 0 12px;color:#ffffff;font-size:22px">${escape(heading)}</h1>
    <p style="margin:0 0 24px;line-height:1.6">${escape(body)}</p>
    ${link ? `<p style="margin:0 0 24px"><a href="${escape(link.url)}" style="display:inline-block;background:#f5c542;color:#0b0a08;padding:14px 24px;font-weight:bold;text-decoration:none">${escape(link.label)}</a></p>` : ""}
    ${code ? `<p style="margin:0 0 24px;color:#f5c542;font-size:28px;letter-spacing:6px">${escape(code)}</p>` : ""}
    <p style="margin:0;font-size:12px;color:#8c8575">If you did not ask for this, ignore this email.</p>
  </div>
</body>`;

export async function sendMail(messages: Mail[]) {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, MAIL_FROM } = process.env;
  if (!SMTP_HOST) throw new Error("SMTP_HOST is not set.");
  const port = Number(SMTP_PORT) || 465;
  // Supabase gives up on the whole request after 5 seconds, so fail before that.
  const transport = nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure: port === 465,
    auth: SMTP_USER ? { user: SMTP_USER, pass: SMTP_PASSWORD } : undefined,
    connectionTimeout: 4000,
    greetingTimeout: 4000,
    socketTimeout: 4000,
  });
  const from = MAIL_FROM || `VEYLOQ <${SMTP_USER}>`;
  await Promise.all(
    messages.map((message) =>
      transport.sendMail({
        from,
        to: message.to,
        subject: message.subject,
        html: html(message),
        text: [message.heading, message.body, message.link?.url, message.code].filter(Boolean).join("\n\n"),
      }),
    ),
  );
}
