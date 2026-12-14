import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";
const root = resolve("dist");
const types = {
  ".webp": "image/webp",
  ".js": "text/javascript",
  ".css": "text/css",
  ".woff2": "font/woff2",
  ".html": "text/html",
  ".txt": "text/plain",
};
export const server = createServer(async (req, res) => {
  const { pathname, search } = new URL(req.url, "http://localhost");
  if (pathname === "/" || (!extname(pathname) && !pathname.endsWith("/"))) {
    res
      .writeHead(302, {
        Location:
          (pathname === "/" ? "/en/tabernacle/" : pathname + "/") + search,
      })
      .end();
    return;
  }
  const path = resolve(
    root,
    "." + pathname + (pathname.endsWith("/") ? "index.html" : ""),
  );
  try {
    if (!path.startsWith(root + sep)) throw Error();
    const file = await readFile(path);
    res
      .writeHead(200, {
        "Cache-Control": /-[a-zA-Z0-9]{8,16}\.(js|css|woff2|webp|bin)$/.test(
          path,
        )
          ? "public, max-age=31536000, immutable"
          : "no-cache",
        "Content-Type": types[extname(path)] || "application/octet-stream",
      })
      .end(file);
  } catch {
    res.writeHead(404).end();
  }
});
server.listen(Number(process.env.PORT ?? 4173), "127.0.0.1", () =>
  console.log("http://127.0.0.1:" + server.address().port + "/en/tabernacle/"),
);
