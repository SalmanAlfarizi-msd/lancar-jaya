import "reflect-metadata";
import {
  Controller,
  All,
  Req,
  Res,
  Module,
  Injectable,
  type OnApplicationShutdown,
} from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import type { Request, Response } from "express";
import { createDatabase } from "./db";
import { Service, ApiError } from "./service";
import { randomUUID } from "node:crypto";
import { ZodError } from "zod";
import { authenticate } from "./auth";
const authAttempts = new Map<string, { start: number; count: number }>();
let service: Service;
let queue: Promise<unknown> = Promise.resolve();
const limits = new Map<string, { start: number; count: number }>();
@Controller("v1")
class ApiController {
  @All("{*path}") async request(@Req() req: Request, @Res() res: Response) {
    const requestId = randomUUID();
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    const execute = async () => {
      try {
        const path = req.path.replace(/^\/v1\//, "");
        const mutating = !["GET", "HEAD"].includes(req.method);
        if (
          mutating &&
          req.headers.origin &&
          req.headers.origin !==
            (process.env.WEB_ORIGIN || "http://localhost:3000")
        )
          throw new ApiError(403, "Origin ditolak.");
        const ip = req.ip || "local",
          now = Date.now();
        if (limits.size > 10000) limits.clear();
        const bucket = limits.get(ip);
        if (!bucket || now - bucket.start > 60000)
          limits.set(ip, { start: now, count: 1 });
        else if (++bucket.count > 300)
          throw new ApiError(
            429,
            "Terlalu banyak permintaan. Coba lagi sebentar.",
            "RATE_LIMIT",
          );
        if (path === "webhooks/payment" && req.method === "POST") {
          const raw =
            (req as Request & { rawBody?: Buffer }).rawBody?.toString() || "";
          if (
            !service.verifyWebhook(
              raw,
              String(req.headers["x-signature"] || ""),
            )
          )
            throw new ApiError(403, "Signature tidak valid.");
          return res.json(
            await service.db.transaction((tx) =>
              new Service(tx as unknown as typeof service.db).paymentEvent(
                req.body,
              ),
            ),
          );
        }
        const token = req.headers.cookie
          ?.split(";")
          .map((s) => s.trim())
          .find((s) => s.startsWith("lj_session="))
          ?.slice(11);
        const session = await service.session(token);
        if (req.method === "POST" && path === "commerce/recover") {
          const attempt = authAttempts.get("recover:"+ip);
          if (!attempt || now-attempt.start>900000) authAttempts.set("recover:"+ip,{start:now,count:1});
          else if (++attempt.count>10) throw new ApiError(429,"Terlalu banyak percobaan. Coba kembali dalam 15 menit.");
        }
        if (req.method === "POST" && ["auth/login", "auth/register"].includes(path)) {
          const attempt = authAttempts.get(ip);
          if (!attempt || now - attempt.start > 900000) authAttempts.set(ip, { start: now, count: 1 });
          else if (++attempt.count > 20) throw new ApiError(429, "Terlalu banyak percobaan masuk. Coba kembali dalam 15 menit.");
          const newToken = await service.db.transaction(tx => authenticate(new Service(tx as unknown as typeof service.db), path.split("/")[1], req.body, session.identity, session.token));
          res.setHeader("Set-Cookie", `lj_session=${newToken}; HttpOnly; SameSite=Lax; Path=/; Max-Age=604800${process.env.COOKIE_SECURE === "true" ? "; Secure" : ""}`);
          return res.json({ ok: true });
        }
        if (session.fresh)
          res.setHeader(
            "Set-Cookie",
            `lj_session=${session.token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=604800${process.env.COOKIE_SECURE === "true" ? "; Secure" : ""}`,
          );
        const dispatch = (s: Service) =>
          s.handle(
            req.method,
            path,
            req.body || {},
            new URLSearchParams(req.url.split("?")[1]),
            session.identity,
            req.headers["idempotency-key"] as string | undefined,
          );
        const result = mutating
          ? await service.db.transaction((tx) =>
              dispatch(new Service(tx as unknown as typeof service.db)),
            )
          : await dispatch(service);
        if (path.startsWith("commerce/media/") && req.method === "GET" && result.media) {
          res.setHeader("Content-Type", result.mime);
          return res.send(Buffer.from(result.base64, "base64"));
        }
        return res.json(result);
      } catch (error) {
        const e = error as Error;
        const status =
          e instanceof ApiError ? e.status : e instanceof ZodError ? 400 : 500;
        return res.status(status).json({
          code:
            e instanceof ApiError
              ? e.code
              : status === 400
                ? "VALIDATION"
                : "INTERNAL",
          message:
            status === 500
              ? "Permintaan gagal diproses. Periksa konfigurasi atau coba lagi."
              : e.message,
          fieldErrors: e instanceof ZodError ? e.flatten().fieldErrors : {},
          requestId,
          retryable: status >= 500,
        });
      }
    };
    // Serialize local sandbox operations to ensure no concurrent redemption/checkout races.
    const next = queue.then(execute, execute);
    queue = next.then(
      () => undefined,
      () => undefined,
    );
    return next;
  }
}
@Injectable()
class DatabaseShutdown implements OnApplicationShutdown {
  async onApplicationShutdown() {
    await service?.db.close();
  }
}
@Module({ controllers: [ApiController], providers: [DatabaseShutdown] })
class AppModule {}
async function main() {
  service = new Service(
    await createDatabase(
      process.env.DATABASE_PATH || ".data/lancar-jaya-thesis",
    ),
  );
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: ["error", "warn"],
    rawBody: true,
  });
  app.useBodyParser("json", { limit: "7mb" });
  app.enableShutdownHooks();
  await app.listen(Number(process.env.PORT || 4000), "127.0.0.1");
  console.log("Lancar Jaya API sandbox http://127.0.0.1:4000/v1/health");
}
main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
