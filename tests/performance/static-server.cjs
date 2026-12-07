const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const zlib = require("node:zlib");

const ROOT = path.resolve(__dirname, "../..");
const PORT = 4173;
const TYPES = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2"
};
const COMPRESSIBLE = new Set([
  "text/css",
  "text/html",
  "text/javascript",
  "application/javascript",
  "application/json",
  "application/xml",
  "image/svg+xml",
  "text/plain"
]);

function sendError(response, status, message) {
  response.writeHead(status, { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" });
  response.end(message);
}

const server = http.createServer((request, response) => {
  if (request.method !== "GET" && request.method !== "HEAD") {
    sendError(response, 405, "Method not allowed");
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent(new URL(request.url, "http://127.0.0.1:" + PORT).pathname);
  } catch (_) {
    sendError(response, 400, "Invalid URL");
    return;
  }

  if (pathname.endsWith("/")) pathname += "index.html";
  const filePath = path.resolve(ROOT, "." + pathname);
  if (filePath !== ROOT && !filePath.startsWith(ROOT + path.sep)) {
    sendError(response, 403, "Forbidden");
    return;
  }

  fs.stat(filePath, (statError, stat) => {
    if (statError || !stat.isFile()) {
      sendError(response, 404, "Not found");
      return;
    }

    const contentType = TYPES[path.extname(filePath).toLowerCase()] || "application/octet-stream";
    const baseHeaders = {
      "Content-Type": contentType,
      "Cache-Control": "no-cache",
      "X-Content-Type-Options": "nosniff",\n      "Vary": "Accept-Encoding"
    };
    const acceptsGzip = /(?:^|,)\\s*gzip\\s*(?:,|$)/i.test(request.headers["accept-encoding"] || "");
    const compress = acceptsGzip && COMPRESSIBLE.has(contentType.split(";")[0]);

    if (compress) {
      baseHeaders["Content-Encoding"] = "gzip";
      baseHeaders["Vary"] = "Accept-Encoding";
    }

    response.writeHead(200, baseHeaders);
    if (request.method === "HEAD") {
      response.end();
      return;
    }

    const source = fs.createReadStream(filePath);
    source.on("error", () => {
      if (!response.headersSent) sendError(response, 500, "Unable to read file");
      else response.destroy();
    });
    if (compress) source.pipe(zlib.createGzip({ level: 6 })).pipe(response);
    else source.pipe(response);
  });
});

server.listen(PORT, "127.0.0.1");
