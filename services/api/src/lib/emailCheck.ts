import { promises as dns } from "dns";

// Free, local "is this a real mailbox domain?" checks. (Proof that the person OWNS the address comes from the
// verification code; these checks just reject obvious junk before we spend an email on it.)
let disposable: Set<string> | null = null;
const list = (): Set<string> => (disposable ??= new Set<string>(require("disposable-email-domains") as string[]));

/** True for throwaway-mail domains such as mailinator.com, including their subdomains. */
export function isDisposable(domain: string): boolean {
  const parts = domain.toLowerCase().split(".");
  for (let i = 0; i < parts.length - 1; i++) if (list().has(parts.slice(i).join("."))) return true;
  return false;
}

// ---- Offline checks (no network): catch made-up and mistyped addresses before we spend an email on them ----
const COMMON_DOMAINS = ["gmail.com", "yahoo.com", "yahoo.in", "yahoo.co.in", "outlook.com", "hotmail.com", "live.com", "icloud.com", "proton.me", "protonmail.com", "rediffmail.com"];
const JUNK_NAMES = new Set(["test", "testing", "tester", "fake", "none", "null", "abc", "abcd", "abcde", "xyz", "asdf", "asdfgh", "qwerty", "example", "sample", "demo", "noreply", "no-reply", "nobody", "email", "mail", "user", "name"]);

function distance(a: string, b: string): number {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)] as number[]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
    dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return dp[a.length][b.length];
}

/** Returns a problem description if the address cannot be real, otherwise null. Pure function, no network. */
export function localCheck(email: string): string | null {
  const [localRaw, domainRaw] = email.toLowerCase().split("@");
  if (!localRaw || !domainRaw) return "Enter a valid email address";
  const domain = domainRaw;
  // Mistyped well-known provider, e.g. gmial.com -> gmail.com
  if (!COMMON_DOMAINS.includes(domain)) {
    const close = COMMON_DOMAINS.find((d) => distance(domain, d) <= 1 || (d.length >= 9 && distance(domain, d) <= 2 && domain[0] === d[0]));
    if (close) return `Did you mean ${localRaw}@${close}?`;
  }
  const base = localRaw.split("+")[0];
  if (JUNK_NAMES.has(base)) return "Please use your own real email address";
  if (/^(.)\1{3,}/.test(base)) return "Please use your own real email address"; // aaaa, 1111...
  // Gmail's real rules: 6-30 characters, letters/digits/dots only, no leading/trailing/double dots.
  if (domain === "gmail.com" || domain === "googlemail.com") {
    const g = base.replace(/\./g, "");
    if (base.length < 6 || base.length > 30 || !/^[a-z0-9.]+$/.test(base) || base.startsWith(".") || base.endsWith(".") || base.includes("..") || g.length < 6)
      return "That is not a valid Gmail address. Gmail names are 6-30 letters or numbers.";
  }
  return null;
}

const resolver = new dns.Resolver({ timeout: 3000, tries: 2 });
const NOT_FOUND = new Set(["ENOTFOUND", "ENODATA"]);

export type EmailVerdict = { ok: true } | { ok: false; reason: string };

export async function checkEmailDomain(email: string): Promise<EmailVerdict> {
  const domain = email.split("@")[1]?.toLowerCase();
  if (!domain || !domain.includes(".")) return { ok: false, reason: "Enter a valid email address" };
  if (isDisposable(domain)) return { ok: false, reason: "Temporary or disposable email addresses are not allowed" };
  const local = localCheck(email);
  if (local) return { ok: false, reason: local };
  try {
    const mx = await resolver.resolveMx(domain);
    // A lone "." MX is the standard way for a domain to say "we accept no mail".
    if (mx.length > 0 && mx.some((m) => m.exchange && m.exchange !== ".")) return { ok: true };
    if (mx.length > 0) return { ok: false, reason: "That email domain does not accept mail" };
  } catch (e) {
    if (!NOT_FOUND.has((e as NodeJS.ErrnoException).code ?? "")) return { ok: true }; // DNS hiccup: don't block a real user
  }
  try { // no MX record: mail servers fall back to the domain's own address
    await resolver.resolve4(domain);
    return { ok: true };
  } catch (e) {
    if (NOT_FOUND.has((e as NodeJS.ErrnoException).code ?? "")) return { ok: false, reason: "That email domain does not exist" };
    return { ok: true };
  }
}

// ---- Optional real-mailbox check through Abstract ----
// Abstract has two email APIs with DIFFERENT keys and addresses:
//   * Email Reputation (newer; what a new account's default key is for): emailreputation.abstractapi.com
//   * Email Validation (older):                                         emailvalidation.abstractapi.com
// We try the newer one first and fall back to the older one if the key is rejected (401).
// Enabled only when ABSTRACT_EMAIL_API_KEY is set. The free plan is small, so this runs LAST (after the free offline
// and DNS checks), remembers answers, and FAILS OPEN: if Abstract is slow, over quota or unsure, the person is let
// through and the emailed code is the final proof.
const mailboxCache = new Map<string, { at: number; verdict: EmailVerdict }>();
const MAILBOX_TTL_MS = 24 * 60 * 60_000;
const NO_SUCH_ADDRESS = "That email address does not appear to exist. Check it and try again.";

type ReputationReply = { email_deliverability?: { status?: string; status_detail?: string | null; is_format_valid?: boolean | null }; email_quality?: { is_disposable?: boolean | null } };
type ValidationReply = { deliverability?: string; is_valid_format?: { value?: boolean | null }; is_disposable_email?: { value?: boolean | null } };

function readReputation(d: ReputationReply): EmailVerdict {
  const del = d.email_deliverability;
  if (del?.is_format_valid === false) return { ok: false, reason: "Enter a valid email address" };
  if (d.email_quality?.is_disposable === true) return { ok: false, reason: "Temporary or disposable email addresses are not allowed" };
  // Only "this address cannot exist" answers block. A full mailbox or an unreachable server is not proof of a fake address.
  const gone = ["invalid_mailbox", "dns_record_not_found", "invalid format"];
  if (del?.status?.toLowerCase() === "undeliverable" && gone.includes((del.status_detail ?? "").toLowerCase())) return { ok: false, reason: NO_SUCH_ADDRESS };
  return { ok: true };
}
function readValidation(d: ValidationReply): EmailVerdict {
  if (d.is_valid_format?.value === false) return { ok: false, reason: "Enter a valid email address" };
  if (d.is_disposable_email?.value === true) return { ok: false, reason: "Temporary or disposable email addresses are not allowed" };
  if (d.deliverability === "UNDELIVERABLE") return { ok: false, reason: NO_SUCH_ADDRESS };
  return { ok: true };
}

export async function checkMailboxExists(email: string): Promise<EmailVerdict> {
  // Tolerate a key pasted with spaces or surrounding quotes (a common cause of a 401 from Abstract).
  const key = process.env.ABSTRACT_EMAIL_API_KEY?.trim().replace(/^["']|["']$/g, "").trim();
  if (!key) return { ok: true };
  const hit = mailboxCache.get(email);
  if (hit && Date.now() - hit.at < MAILBOX_TTL_MS) return hit.verdict;
  const domain = email.split("@")[1];
  try {
    const q = `api_key=${encodeURIComponent(key)}&email=${encodeURIComponent(email)}`;
    let api = "reputation";
    let res = await fetch(`https://emailreputation.abstractapi.com/v1/?${q}&fields=email_deliverability,email_quality.is_disposable`, { signal: AbortSignal.timeout(4000) });
    if (res.status === 401) { // not a key for the newer product: try the older Email Validation API
      api = "validation";
      res = await fetch(`https://emailvalidation.abstractapi.com/v1/?${q}&auto_correct=false`, { signal: AbortSignal.timeout(4000) });
    }
    if (!res.ok) { console.warn(`[abstract] ${domain}: ${api} API answered HTTP ${res.status}, letting signup through`); return { ok: true }; } // 401 bad key, 422/403 quota used up, 429 rate limit, 5xx
    const data = await res.json();
    const verdict = api === "reputation" ? readReputation(data as ReputationReply) : readValidation(data as ValidationReply);
    const seen = api === "reputation" ? `${(data as ReputationReply).email_deliverability?.status ?? "?"}/${(data as ReputationReply).email_deliverability?.status_detail ?? "-"}` : (data as ValidationReply).deliverability ?? "?";
    console.log(`[abstract] ${domain}: ${api} API says ${seen} -> ${verdict.ok ? "allowed" : "BLOCKED"}`);
    if (mailboxCache.size > 1000) mailboxCache.clear();
    mailboxCache.set(email, { at: Date.now(), verdict });
    return verdict;
  } catch (e) { console.warn(`[abstract] check failed (${(e as Error).message}), letting signup through`); return { ok: true }; }
}
