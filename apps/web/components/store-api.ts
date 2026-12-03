let sessionReady: Promise<void> | undefined;
export function ensureSession() {
  return (sessionReady ??= fetch("/v1/session")
    .then((r) => {
      if (!r.ok) throw new Error("Sesi gagal diinisialisasi.");
    })
    .catch((e) => {
      sessionReady = undefined;
      throw e;
    }));
}
export async function api(
  path: string,
  method = "GET",
  body?: unknown,
  key?: string,
) {
  await ensureSession();
  const r = await fetch("/v1/" + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(key ? { "Idempotency-Key": key } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const d = await r.json();
  if (!r.ok) throw new Error(d.message || "Permintaan gagal. Coba lagi.");
  return d;
}
