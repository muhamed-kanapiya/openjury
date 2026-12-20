// Small static server for local use: npm start
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("..", import.meta.url)), port = Number(process.env.PORT ?? 4180);
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml" };
createServer(async (q, r) => {
  try {
    const p = decodeURIComponent(new URL(q.url, "http://x").pathname), f = normalize(join(root, p.endsWith("/") ? p + "index.html" : p));
    if (!f.startsWith(root.endsWith(sep) ? root : root + sep)) throw 0;
    const b = await readFile(f);
    r.writeHead(200, { "content-type": (T[extname(f)] ?? "application/octet-stream") + "; charset=utf-8" }).end(b);
  } catch { r.writeHead(404).end("Not found"); }
}).listen(port, "127.0.0.1", () => console.log(`http://localhost:${port}`));
