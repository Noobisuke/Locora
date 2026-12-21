import test from "node:test";
import assert from "node:assert/strict";
import { checkEmailDomain, isDisposable, localCheck, checkMailboxExists } from "../src/lib/emailCheck.ts";

test("blocks well-known disposable domains and their subdomains", () => {
  assert.equal(isDisposable("mailinator.com"), true);
  assert.equal(isDisposable("MAILINATOR.com"), true);
  assert.equal(isDisposable("foo.mailinator.com"), true);
});
test("allows normal providers", () => {
  for (const d of ["gmail.com", "outlook.com", "yahoo.com", "icloud.com", "proton.me", "mycompany.in"]) assert.equal(isDisposable(d), false, d);
});
test("rejects malformed addresses without any network call", async () => {
  assert.deepEqual((await checkEmailDomain("nobody@localhost")).ok, false);
  const r = await checkEmailDomain("x@mailinator.com");
  assert.equal(r.ok, false);
});

test("offline checks reject made-up and mistyped addresses", () => {
  assert.match(localCheck("rahul@gmial.com")!, /Did you mean rahul@gmail.com/);
  assert.ok(localCheck("abc@gmail.com"));        // too short for Gmail
  assert.ok(localCheck("test@yahoo.com"));       // placeholder name
  assert.ok(localCheck("aaaaaa@gmail.com"));     // repeated characters
  assert.ok(localCheck("john..doe@gmail.com"));  // invalid dots
});
test("offline checks accept normal addresses", () => {
  for (const e of ["rahul.sharma92@gmail.com", "jagjot@outlook.com", "priyasharma+shop@gmail.com", "owner@mycompany.in"]) assert.equal(localCheck(e), null, e);
});

test("mailbox check: newer Reputation API, fallback to older Validation API, and fail-open", async () => {
  const realFetch = globalThis.fetch;
  process.env.ABSTRACT_EMAIL_API_KEY = " \"k\" "; // spaces and quotes are tolerated
  type Route = (url: string) => Response;
  const mock = (route: Route) => (globalThis.fetch = (async (u: string) => route(String(u))) as typeof fetch);
  const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });
  const isNew = (u: string) => u.includes("emailreputation.");
  try {
    // newer API: invalid mailbox blocks
    mock((u) => isNew(u) ? json(200, { email_deliverability: { status: "undeliverable", status_detail: "invalid_mailbox", is_format_valid: true }, email_quality: { is_disposable: false } }) : json(500, {}));
    assert.equal((await checkMailboxExists("nobody1@example.org")).ok, false);
    // newer API: unknown / full mailbox / unreachable server never block
    for (const [i, st] of [["unknown", null], ["undeliverable", "full_mailbox"], ["undeliverable", "unavailable_server"]].entries()) {
      mock(() => json(200, { email_deliverability: { status: st[0], status_detail: st[1], is_format_valid: true }, email_quality: { is_disposable: false } }));
      assert.equal((await checkMailboxExists(`soft${i}@example.org`)).ok, true, String(st));
    }
    // newer API: disposable blocks
    mock(() => json(200, { email_deliverability: { status: "deliverable" }, email_quality: { is_disposable: true } }));
    assert.equal((await checkMailboxExists("temp1@example.org")).ok, false);
    // key only valid for the older API: 401 on the new one, then the old one decides
    mock((u) => isNew(u) ? json(401, { error: { code: "unauthorized" } }) : json(200, { deliverability: "UNDELIVERABLE", is_valid_format: { value: true }, is_disposable_email: { value: false } }));
    assert.equal((await checkMailboxExists("old1@example.org")).ok, false);
    // quota / errors / network failure / missing key: fail open
    mock(() => json(422, { error: "quota" }));
    assert.equal((await checkMailboxExists("quota1@example.org")).ok, true);
    mock(() => json(401, {}));
    assert.equal((await checkMailboxExists("badkey1@example.org")).ok, true);
    globalThis.fetch = (async () => { throw new Error("network"); }) as typeof fetch;
    assert.equal((await checkMailboxExists("down1@example.org")).ok, true);
    delete process.env.ABSTRACT_EMAIL_API_KEY;
    assert.equal((await checkMailboxExists("nokey@example.org")).ok, true);
  } finally { globalThis.fetch = realFetch; delete process.env.ABSTRACT_EMAIL_API_KEY; }
});
