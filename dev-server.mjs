// Local dev server: serves dist/ AND mounts /api/proxy (live CORS proxy for Yahoo Finance, Binance, Coinbase, Kraken, Upstox, CoinGecko)
import http from "node:http";
import fs from "node:fs";
import path from "node:path";

const PORT = Number(process.env.PORT || 4173);
const MIME = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "application/javascript; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".json": "application/json" };
const ALLOW = new Set([
  "api.binance.com", "data-api.binance.vision", "api.coingecko.com",
  "api.exchange.coinbase.com", "api.kraken.com", "api.upstox.com", "query1.finance.yahoo.com",
]);

http.createServer(async (req, res) => {
  const urlObj = new URL(req.url, `http://127.0.0.1:${PORT}`);
  if (urlObj.pathname === "/api/proxy") {
    let target;
    try { target = new URL(urlObj.searchParams.get("url") || ""); } catch { res.writeHead(400); return res.end('{"error":"invalid url"}'); }
    if (target.protocol !== "https:" || !ALLOW.has(target.hostname)) { res.writeHead(403); return res.end('{"error":"forbidden host"}'); }
    const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 10000);
    try {
      const r = await fetch(target, { signal: ctl.signal, redirect: "error", headers: { accept: "application/json", "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36" } });
      const buf = Buffer.from(await r.arrayBuffer());
      res.writeHead(r.status, { "Content-Type": r.headers.get("content-type") || "application/json", "Cache-Control": "public, max-age=5", "X-ChartKu-Proxy": "1" });
      return res.end(buf);
    } catch {
      res.writeHead(502); return res.end('{"error":"upstream failed"}');
    } finally { clearTimeout(to); }
  }
  const rel = urlObj.pathname === "/" ? "index.html" : urlObj.pathname.replace(/^\/+/, "");
  const filePath = path.join(process.cwd(), "dist", rel);
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) { res.writeHead(404); return res.end("Not found"); }
  res.writeHead(200, { "Content-Type": MIME[path.extname(filePath)] || "application/octet-stream" });
  fs.createReadStream(filePath).pipe(res);
}).listen(PORT, "127.0.0.1", () => console.log(`ChartKu dev server ready at http://localhost:${PORT} (with /api/proxy)`));
