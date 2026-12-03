import { test } from "node:test";
import assert from "node:assert/strict";
import { createDatabase } from "../apps/api/db";
import { Service } from "../apps/api/service";
import { authenticate } from "../apps/api/auth";

test("customer registration, session rotation, login and ownership isolation", async () => {
  const db = await createDatabase();
  try {
    const s = new Service(db);
    const guest = await s.session();
    await s.put("design", { name: "Desain saya" }, guest.identity.owner);
    const input = { name: "Pelanggan", email: "TEST@example.com", password: "password-test-123" };
    const token = await authenticate(s, "register", input, guest.identity, guest.token);
    const signed = await s.session(token);
    assert.equal(signed.identity.role, "customer");
    assert.notEqual(signed.identity.owner, guest.identity.owner);
    assert.equal((await s.list("design", signed.identity.owner)).length, 1);
    assert.equal((await s.session(guest.token)).fresh, true);
    await assert.rejects(authenticate(s, "login", { ...input, password: "incorrect-password" }, guest.identity), /tidak cocok/);
    await assert.rejects(authenticate(s, "register", input, guest.identity), /sudah terdaftar/);
    const other = await s.session();
    const login = await authenticate(s, "login", { ...input, email: "test@example.com" }, other.identity, other.token);
    assert.equal((await s.session(login)).identity.owner, signed.identity.owner);
    const account = await s.handle("GET", "account", {}, new URLSearchParams(), signed.identity);
    assert.equal(account.authenticated, true);
    assert.ok(!JSON.stringify(account).includes("password"));
    const rows = await db.query<{password:string}>("SELECT password FROM customer_accounts");
    assert.notEqual(rows.rows[0].password, input.password);
    await s.handle("POST", "auth/logout", {}, new URLSearchParams(), signed.identity);
    assert.equal((await s.session(token)).fresh, true);
    assert.equal((await s.session(login)).fresh, true);
  } finally { await db.close(); }
});
