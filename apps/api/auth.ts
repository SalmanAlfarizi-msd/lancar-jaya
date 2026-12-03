import { randomBytes, randomUUID, createHash, scryptSync, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { Service, ApiError, type Identity } from "./service";

const hash = (value: string) => createHash("sha256").update(value).digest("hex");
const credentials = z.object({
  email: z.string().trim().toLowerCase().max(200).pipe(z.email()),
  password: z.string().min(8, "Kata sandi minimal 8 karakter.").max(128),
});
export async function authenticate(service: Service, action: string, body: unknown, identity: Identity, oldToken?: string) {
  const input = credentials.parse(body);
  const found = await service.db.query<{ id: string; salt: string; password: string; name: string }>(
    "SELECT id,salt,password,name FROM customer_accounts WHERE email=$1", [input.email]);
  let account = found.rows[0];
  if (action === "register") {
    const { name } = z.object({ name: z.string().trim().min(2).max(100) }).parse(body);
    if (account) throw new ApiError(409, "Email sudah terdaftar. Silakan masuk.");
    const salt = randomBytes(16).toString("hex");
    account = { id: randomUUID(), name, salt, password: scryptSync(input.password, salt, 64).toString("hex") };
    await service.db.query("INSERT INTO customer_accounts(id,email,name,salt,password) VALUES($1,$2,$3,$4,$5)",
      [account.id, input.email, name, salt, account.password]);
    await service.put("profile", { name, email: input.email }, account.id);
  } else {
    const candidate = scryptSync(input.password, account?.salt || "unknown-account", 64);
    if (!account || !timingSafeEqual(candidate, Buffer.from(account.password, "hex")))
      throw new ApiError(401, "Email atau kata sandi tidak cocok.");
  }
  // Transfer only an anonymous visitor's records; never move another signed-in account.
  const previous = await service.db.query("SELECT id FROM customer_accounts WHERE id=$1", [identity.owner]);
  if (!previous.rows.length && identity.role !== "admin") {
    await service.db.query("UPDATE records SET owner=$1 WHERE owner=$2 AND kind <> 'profile'", [account.id, identity.owner]);
  }
  if (oldToken) await service.db.query("DELETE FROM sessions WHERE token=$1", [hash(oldToken)]);
  const token = randomBytes(32).toString("hex");
  await service.db.query("INSERT INTO sessions(token,owner,role,expires) VALUES($1,$2,'customer',now()+interval '7 days')", [hash(token), account.id]);
  return token;
}
