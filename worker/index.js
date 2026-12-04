import http from "http";
import { execFile } from "child_process";
import { hasValidWorkerSecret } from "./auth.js";
import { authorizeRenderRequest } from "./ownership.js";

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
    req.on("end", async () => {
      let payload;
      try {
        payload = JSON.parse(body || "{}");
      } catch {
        res.writeHead(400, { "content-type": "application/json" });
        res.end(JSON.stringify({ error: "Invalid JSON payload" }));
        return;
      }

      if (
        !payload ||
        typeof payload !== "object" ||
        Array.isArray(payload) ||
        typeof payload.projectId !== "string" ||
        typeof payload.userId !== "string" ||
        !Array.isArray(payload.inputAssetIds) ||
        payload.inputAssetIds.length > 100
      ) {
        res.writeHead(400, { "content-type": "application/json" });
        res.end(JSON.stringify({ error: "Invalid render request" }));
        return;
      }

      try {
        const authorized = await authorizeRenderRequest(payload);
        if (!authorized) {
          res.writeHead(404, { "content-type": "application/json" });
          res.end(JSON.stringify({ error: "Not found" }));
          return;
        }
      } catch {
        res.writeHead(503, { "content-type": "application/json" });
        res.end(JSON.stringify({ error: "Unable to verify render ownership" }));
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
    });
    return;
  }

  res.writeHead(404);
  res.end();
});

server.listen(PORT, () => {
  console.log(`AKUKO FFmpeg worker listening on port ${PORT}`);
});

