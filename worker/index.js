import http from "http";
import { execFile } from "child_process";
import { hasValidWorkerSecret } from "./auth.js";

const PORT = process.env.PORT || 3001;

const server = http.createServer((req, res) => {
  if (req.url === "/health" && req.method === "GET") {
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ status: "ok", worker: "ffmpeg" }));
    return;
  }

  if (req.url === "/render" && req.method === "POST") {
    if (!process.env.WORKER_SHARED_SECRET) {
      res.writeHead(503, { "content-type": "application/json" });
      res.end(JSON.stringify({ error: "Worker authentication is not configured" }));
      return;
    }

    if (!hasValidWorkerSecret(req.headers.authorization, process.env.WORKER_SHARED_SECRET)) {
      res.writeHead(404, { "content-type": "application/json" });
      res.end(JSON.stringify({ error: "Not found" }));
      return;
    }

    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > 65536) {
        res.writeHead(413, { "content-type": "application/json" });
        res.end(JSON.stringify({ error: "Request body too large" }));
        req.destroy();
      }
    });
    req.on("end", () => {
      try {
        const payload = JSON.parse(body || "{}");
        if (typeof payload.projectId !== "string" || payload.projectId.length > 128) {
          res.writeHead(400, { "content-type": "application/json" });
          res.end(JSON.stringify({ error: "Invalid render request" }));
          return;
        }

        execFile("ffmpeg", ["-version"], (err, stdout) => {
          if (err) {
            res.writeHead(500, { "content-type": "application/json" });
            res.end(JSON.stringify({ error: "FFmpeg unavailable" }));
            return;
          }
          res.writeHead(202, { "content-type": "application/json" });
          res.end(
            JSON.stringify({
              accepted: true,
              projectId: payload.projectId,
              resolution: payload.resolution || "1080p",
              ffmpegVersion: stdout.split("\n")[0],
            })
          );
        });
      } catch {
        res.writeHead(400, { "content-type": "application/json" });
        res.end(JSON.stringify({ error: "Invalid JSON payload" }));
      }
    });
    return;
  }

  res.writeHead(404);
  res.end();
});

server.listen(PORT, () => {
  console.log(`AKUKO FFmpeg worker listening on port ${PORT}`);
});

