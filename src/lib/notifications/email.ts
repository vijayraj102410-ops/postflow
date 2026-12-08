import { Resend } from "resend";

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;
const FROM = process.env.EMAIL_FROM || "PostFlow <notifications@postflow.app>";

export async function sendPostNotificationEmail(params: {
  to: string;
  type: "published" | "failed";
  postTitle: string;
  links?: { platform: string; url: string }[];
  errorMessage?: string;
  dashboardUrl?: string;
}) {
  if (!resend || !params.to) return;

  const isSuccess = params.type === "published";
  const subject = isSuccess
    ? `Published: ${params.postTitle}`
    : `Action Needed: Failed to publish "${params.postTitle}"`;

  const linksHtml = (params.links || [])
    .map(
      (l) =>
        `<li style="margin:6px 0;"><a href="${l.url}" style="color:#ec4899;font-weight:600;text-decoration:none;">View on ${l.platform} &rarr;</a></li>`
    )
    .join("");

  const html = `
  <div style="font-family:Inter,system-ui,sans-serif;background:#09090b;color:#f4f4f5;padding:32px;border-radius:16px;max-width:560px;margin:auto;">
    <div style="font-size:20px;font-weight:800;background:linear-gradient(90deg,#9333ea,#ec4899,#f97316);-webkit-background-clip:text;color:transparent;margin-bottom:16px;">
      PostFlow
    </div>
    <h2 style="margin:0 0 12px;font-size:18px;color:#ffffff;">
      ${isSuccess ? "Your video is live!" : "Publishing failed after retries"}
    </h2>
    <p style="color:#a1a1aa;font-size:14px;line-height:1.6;margin:0 0 16px;">
      <strong>${params.postTitle}</strong>
    </p>
    ${isSuccess && linksHtml ? `<ul style="padding-left:18px;margin:0 0 20px;">${linksHtml}</ul>` : ""}
    ${
      !isSuccess && params.errorMessage
        ? `<div style="background:#3f1219;border:1px solid #881337;color:#fda4af;padding:12px 14px;border-radius:10px;font-size:13px;margin-bottom:20px;">${params.errorMessage}</div>`
        : ""
    }
    <a href="${params.dashboardUrl || process.env.NEXT_PUBLIC_APP_URL + "/dashboard"}"
       style="display:inline-block;padding:10px 18px;border-radius:10px;background:linear-gradient(135deg,#9333ea,#ec4899,#f97316);color:#ffffff;font-weight:600;font-size:14px;text-decoration:none;">
      Open PostFlow Dashboard
    </a>
  </div>
  `;

  try {
    await resend.emails.send({ from: FROM, to: params.to, subject, html });
  } catch (err) {
    console.error("[PostFlow Email] Failed to send notification:", err);
  }
}
