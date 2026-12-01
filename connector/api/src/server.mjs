import http from "node:http";
import { enrichTicket } from "./slaEngine.mjs";
import { getAssetByTag, listAssets } from "./assetCatalog.mjs";

const PORT = Number(process.env.PORT || 3080);
const API_KEY = process.env.HELPDESK_API_KEY || "anovia-dev-api-key";

function sendJson(res, statusCode, data) {
  const body = JSON.stringify(data, null, 2);
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type, x-api-key",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS"
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 1_000_000) {
        reject(new Error("Payload too large."));
      }
    });
    req.on("end", () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error("Malformed JSON payload."));
      }
    });
    req.on("error", reject);
  });
}

function isAuthorized(req) {
  const providedKey = req.headers["x-api-key"];
  return providedKey === API_KEY;
}

/**
 * Creates the HTTP server instance (exported separately for deterministic unit testing).
 */
export function createServer() {
  return http.createServer(async (req, res) => {
    const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
    const { pathname } = url;

    if (req.method === "OPTIONS") {
      res.writeHead(204, {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "Content-Type, x-api-key",
        "Access-Control-Allow-Methods": "GET, POST, OPTIONS"
      });
      return res.end();
    }

    // Unauthenticated health probe for Azure / monitoring
    if (req.method === "GET" && pathname === "/api/v1/health") {
      return sendJson(res, 200, {
        status: "healthy",
        service: "helpdesk-enrichment-api",
        timestamp: new Date().toISOString()
      });
    }

    if (!isAuthorized(req)) {
      return sendJson(res, 401, {
        error: "Unauthorized",
        message: "Valid x-api-key header is required."
      });
    }

    if (req.method === "POST" && pathname === "/api/v1/tickets/enrich") {
      try {
        const body = await readJsonBody(req);
        const result = enrichTicket(body);
        const assetDetails = result.assetTagNormalized
          ? getAssetByTag(result.assetTagNormalized)
          : null;

        return sendJson(res, 200, {
          ...result,
          assetFound: Boolean(assetDetails),
          assetDetails
        });
      } catch (err) {
        return sendJson(res, 400, {
          error: "BadRequest",
          message: err.message
        });
      }
    }

    if (req.method === "GET" && pathname === "/api/v1/assets") {
      return sendJson(res, 200, { items: listAssets() });
    }

    if (req.method === "GET" && pathname.startsWith("/api/v1/assets/")) {
      const assetTag = decodeURIComponent(pathname.replace("/api/v1/assets/", ""));
      const asset = getAssetByTag(assetTag);
      if (!asset) {
        return sendJson(res, 404, {
          error: "NotFound",
          message: `Asset '${assetTag}' was not found in CMDB.`
        });
      }
      return sendJson(res, 200, asset);
    }

    return sendJson(res, 404, {
      error: "NotFound",
      message: `Route ${req.method} ${pathname} does not exist.`
    });
  });
}

// Start listener only when executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  const server = createServer();
  server.listen(PORT, () => {
    console.log(`Helpdesk Enrichment API listening on http://localhost:${PORT}`);
  });
}
