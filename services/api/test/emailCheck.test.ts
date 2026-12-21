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

test("mailbox check blocks UNDELIVERABLE, allows everything else, and fails open", async () => {
  const realFetch = globalThis.fetch;
  process.env.ABSTRACT_EMAIL_API_KEY = "k";
  const reply = (status: number, body: unknown) => (globalThis.fetch = (async () => new Response(JSON.stringify(body), { status })) as typeof fetch);
  try {
    reply(200, { deliverability: "UNDELIVERABLE", is_valid_format: { value: true }, is_disposable_email: { value: false } });
    assert.equal((await checkMailboxExists("nobody1@example.org")).ok, false);
    reply(200, { deliverability: "UNKNOWN", is_valid_format: { value: true }, is_disposable_email: { value: false } });
    assert.equal((await checkMailboxExists("maybe1@example.org")).ok, true);
    reply(422, { error: { message: "quota" } });
    assert.equal((await checkMailboxExists("quota1@example.org")).ok, true);
    globalThis.fetch = (async () => { throw new Error("network"); }) as typeof fetch;
    assert.equal((await checkMailboxExists("down1@example.org")).ok, true);
    delete process.env.ABSTRACT_EMAIL_API_KEY;
    assert.equal((await checkMailboxExists("nokey@example.org")).ok, true);
  } finally { globalThis.fetch = realFetch; delete process.env.ABSTRACT_EMAIL_API_KEY; }
});
