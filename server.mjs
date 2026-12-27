import { createServer } from "node:http";
import { readFile } from "node:fs/promises";

const merchant = new URL(process.env.MERCHANT_URL || "http://127.0.0.1:3102");
const files = new Map([
  ["/", ["index.html", "text/html"]],
  ["/app.js", ["app.js", "text/javascript"]],
  ["/style.css", ["style.css", "text/css"]],
]);
const api = "/api/pos/v1/";
const routes = new Map([
  ["login", "POST"],
  ["logout", "POST"],
  ["catalog", "GET"],
  ["sales", "GET,POST"],
]);

createServer(async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
  );
  try {
    const url = new URL(req.url, "http://localhost");
    const file = files.get(url.pathname);
    if (file && req.method === "GET") {
      const data = await readFile(
        new URL("./public/" + file[0], import.meta.url),
      );
      res
        .writeHead(200, { "Content-Type": file[1] + "; charset=utf-8" })
        .end(data);
      return;
    }
    const resource =
      url.pathname.startsWith(api) && url.pathname.slice(api.length);
    if (!routes.get(resource)?.split(",").includes(req.method)) {
      res.writeHead(404).end();
      return;
    }
    const headers = new Headers();
    const session = req.headers.cookie
      ?.split(/;\s*/)
      .find((c) => /^pos_cashier_v1=pos_[\w-]+$/.test(c));
    if (session) headers.set("Cookie", session);
    let body;
    if (req.method === "POST") {
      if (
        req.headers.origin &&
        new URL(req.headers.origin).host !== req.headers.host
      ) {
        res.writeHead(403).end();
        return;
      }
      if (req.headers["content-type"]?.split(";")[0] !== "application/json") {
        res.writeHead(415).end();
        return;
      }
      const chunks = [];
      let size = 0;
      for await (const chunk of req) {
        size += chunk.length;
        if (size > 16384) {
          res.writeHead(413).end();
          return;
        }
        chunks.push(chunk);
      }
      body = Buffer.concat(chunks);
      headers.set("Content-Type", "application/json");
    }
    const upstream = await fetch(
      new URL(api + resource + url.search, merchant),
      {
        method: req.method,
        headers,
        body,
        redirect: "error",
        signal: AbortSignal.timeout(12000),
      },
    );
    const cookie = upstream.headers
      .getSetCookie()
      .find((c) => c.startsWith("pos_cashier_v1="));
    if (cookie) res.setHeader("Set-Cookie", cookie);
    res
      .writeHead(upstream.status, { "Content-Type": "application/json" })
      .end(await upstream.text());
  } catch {
    if (!res.headersSent)
      res.writeHead(502, { "Content-Type": "application/json" });
    res.end(
      JSON.stringify({ error: "Koneksi ke merchant terputus. Coba lagi." }),
    );
  }
}).listen(Number(process.env.PORT || 3103), process.env.HOST || "127.0.0.1");
