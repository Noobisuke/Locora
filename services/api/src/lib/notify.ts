import { prisma } from "../db";
import { config } from "../config";
import { mailConfigured, sendMail } from "./mailer";

const adminUrl = () => `${(config.WEB_URL ?? config.CORS_ORIGINS.split(",")[0] ?? "").trim().replace(/\/+$/, "")}/admin?tab=applications`;
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));

type App = { storeName: string; description: string | null; contactPhone: string; address: string; serviceArea: string };

// Tells every active admin that a seller application is waiting. Never throws: a mail problem must not
// stop the application from being saved (it is already visible in the admin panel either way).
export async function notifyAdminsOfApplication(app: App, applicant: { name: string; email: string }): Promise<void> {
  if (!mailConfigured()) return;
  try {
    const admins = await prisma.user.findMany({ where: { role: "ADMIN", isActive: true }, select: { email: true } });
    const text = `New seller application on Locora\n\nStore: ${app.storeName}\nApplicant: ${applicant.name} (${applicant.email})\nPhone: ${app.contactPhone}\nAddress: ${app.address}\nService area: ${app.serviceArea}\n${app.description ? `About: ${app.description}\n` : ""}\nReview it here: ${adminUrl()}`;
    const html = `<p><b>New seller application on Locora</b></p><p><b>Store:</b> ${esc(app.storeName)}<br><b>Applicant:</b> ${esc(applicant.name)} (${esc(applicant.email)})<br><b>Phone:</b> ${esc(app.contactPhone)}<br><b>Address:</b> ${esc(app.address)}<br><b>Service area:</b> ${esc(app.serviceArea)}</p>${app.description ? `<p><i>${esc(app.description)}</i></p>` : ""}<p><a href="${adminUrl()}">Review the application</a></p>`;
    await Promise.allSettled(admins.map((a) => sendMail(a.email, `New seller application: ${app.storeName}`, text, html)));
  } catch (e) { console.error("admin notification failed", (e as Error).message); }
}

// Tells the applicant the outcome.
export async function notifyApplicantOfDecision(to: string, storeName: string, approved: boolean, note?: string | null): Promise<void> {
  if (!mailConfigured()) return;
  const base = adminUrl().replace(/\/admin.*/, "");
  const text = approved
    ? `Good news! Your seller application for "${storeName}" was approved. Log in and open Seller Hub to add products: ${base}/seller`
    : `Your seller application for "${storeName}" was not approved.${note ? ` Reason: ${note}` : ""} You can apply again with updated details: ${base}/seller/apply`;
  await sendMail(to, approved ? "Your Locora seller application was approved" : "Update on your Locora seller application", text)
    .catch((e) => console.error("applicant notification failed", e.message));
}
