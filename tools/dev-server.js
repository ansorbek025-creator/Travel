// Oddiy lokal server: `npm run dev` → http://localhost:5500 (faqat kompyuterda; Vercel buni ishlatmaydi)
// Hech qanday qo'shimcha paket kerak emas.
const http = require("http");
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
let port = Number(process.env.PORT) || 5500;

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
};

const server = http.createServer((req, res) => {
  let urlPath = decodeURIComponent(req.url.split("?")[0]);
  if (urlPath === "/") urlPath = "/index.html";

  const file = path.normalize(path.join(ROOT, urlPath));
  // loyiha papkasidan tashqariga chiqib bo'lmaydi; supabase/ papkasi ochilmaydi
  if (!file.startsWith(ROOT + path.sep) || file.includes(path.sep + "supabase" + path.sep)) {
    res.writeHead(403);
    return res.end("Ruxsat yo'q");
  }

  fs.readFile(file, (err, data) => {
    if (err) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      return res.end("Topilmadi");
    }
    res.writeHead(200, {
      "Content-Type": TYPES[path.extname(file).toLowerCase()] || "application/octet-stream",
      "Cache-Control": "no-cache",
    });
    res.end(data);
  });
});

server.on("error", (e) => {
  if (e.code === "EADDRINUSE") {
    console.log(`Port ${port} band, ${port + 1} ni sinab ko'ramiz...`);
    server.listen(++port);
  } else {
    throw e;
  }
});

server.listen(port, () => {
  console.log("\n  SafarGo ishga tushdi:");
  console.log(`  ➜  http://localhost:${port}`);
  console.log(`  ➜  Super admin uchun: http://localhost:${port}/#super`);
  console.log("\n  To'xtatish: Ctrl + C\n");
});
