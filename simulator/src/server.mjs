import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createSimulatorStore } from "./store.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, "..", "public");
const PORT = Number(process.env.SIMULATOR_PORT || 3090);

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8"
};

function sendJson(res, status, data) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(data, null, 2));
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 1_000_000) reject(new Error("Payload too large"));
    });
    req.on("end", () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error("Invalid JSON body"));
      }
    });
    req.on("error", reject);
  });
}

export function createSimulatorServer() {
  const store = createSimulatorStore();

  return http.createServer(async (req, res) => {
    const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
    const { pathname } = url;
    const role = url.searchParams.get("role") || req.headers["x-demo-role"] || "Agent";

    // API routes
    if (pathname === "/api/bootstrap" && req.method === "GET") {
      return sendJson(res, 200, {
        role,
        metadata: store.getMetadata(),
        tickets: store.listTickets(role),
        logs: role === "Manager" ? store.listLogs() : store.listLogs().slice(0, 10),
        notifications: store.listNotifications()
      });
    }

    if (pathname === "/api/tickets" && req.method === "POST") {
      try {
        const body = await readJson(req);
        const result = store.createTicket(body);
        return sendJson(res, result.status, result);
      } catch (err) {
        return sendJson(res, 400, { ok: false, error: err.message });
      }
    }

    if (pathname.startsWith("/api/tickets/") && pathname.endsWith("/approve") && req.method === "POST") {
      const id = pathname.split("/")[3];
      try {
        const body = await readJson(req);
        const result = store.decideApproval(id, body.outcome, body.comments, role);
        return sendJson(res, result.status, result);
      } catch (err) {
        return sendJson(res, 400, { ok: false, error: err.message });
      }
    }

    if (pathname.startsWith("/api/tickets/") && req.method === "PATCH") {
      const id = pathname.split("/")[3];
      try {
        const body = await readJson(req);
        const result = store.updateTicket(id, body, role);
        return sendJson(res, result.status, result);
      } catch (err) {
        return sendJson(res, 400, { ok: false, error: err.message });
      }
    }

    if (pathname === "/api/flows/escalation-sweep" && req.method === "POST") {
      const result = store.runSlaEscalationSweep();
      return sendJson(res, 200, { ok: true, ...result });
    }

    // Static workbench assets
    const targetFile = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
    const safePath = path.normalize(path.join(PUBLIC_DIR, targetFile));
    if (!safePath.startsWith(PUBLIC_DIR) || !fs.existsSync(safePath)) {
      res.writeHead(404);
      return res.end("Not found");
    }

    const ext = path.extname(safePath);
    res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "text/plain" });
    fs.createReadStream(safePath).pipe(res);
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const server = createSimulatorServer();
  server.listen(PORT, () => {
    console.log(`Power Platform Helpdesk Simulator running at http://localhost:${PORT}`);
  });
}
