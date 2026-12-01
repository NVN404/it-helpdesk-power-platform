import test from "node:test";
import assert from "node:assert/strict";
import { enrichTicket } from "../src/slaEngine.mjs";
import { createServer } from "../src/server.mjs";

const TEST_API_KEY = "anovia-dev-api-key";

test("enrichTicket computes SLA due timestamp and L2 approval routing for Software Access", () => {
  const result = enrichTicket({
    ticketNumber: "INC-00101",
    title: "Request Power BI Pro license",
    category: "Software Access",
    priority: "High",
    assetTag: "ast-1001",
    createdAt: "2026-12-01T10:00:00.000Z"
  });

  assert.equal(result.slaHours, 4);
  assert.equal(result.slaDueAt, "2026-12-01T14:00:00.000Z");
  assert.equal(result.supportGroup, "Identity & Access Management");
  assert.equal(result.recommendedTier, "L2");
  assert.equal(result.requiresApproval, true);
  assert.equal(result.autoAssignRequired, true);
  assert.equal(result.assetTagNormalized, "AST-1001");
});

test("enrichTicket escalates Critical priority to L3 with 2-hour SLA", () => {
  const result = enrichTicket({
    ticketNumber: "INC-00102",
    title: "Core VPN gateway unreachable",
    category: "Network & VPN",
    priority: "Critical",
    createdAt: "2026-12-01T10:00:00.000Z"
  });

  assert.equal(result.slaHours, 2);
  assert.equal(result.slaDueAt, "2026-12-01T12:00:00.000Z");
  assert.equal(result.recommendedTier, "L3");
  assert.equal(result.escalationThresholdMinutes, 60);
});

test("HTTP server enforces API key, enriches tickets, and looks up CMDB assets", async () => {
  const server = createServer();
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    // 1. Health endpoint works without API key
    const healthRes = await fetch(`${baseUrl}/api/v1/health`);
    assert.equal(healthRes.status, 200);
    const healthBody = await healthRes.json();
    assert.equal(healthBody.status, "healthy");

    // 2. Protected route rejects missing API key
    const unauthRes = await fetch(`${baseUrl}/api/v1/assets/AST-1001`);
    assert.equal(unauthRes.status, 401);

    // 3. Asset lookup succeeds with API key
    const assetRes = await fetch(`${baseUrl}/api/v1/assets/AST-1001`, {
      headers: { "x-api-key": TEST_API_KEY }
    });
    assert.equal(assetRes.status, 200);
    const assetBody = await assetRes.json();
    assert.equal(assetBody.model, "ThinkPad X1 Carbon Gen 12");

    // 4. Ticket enrichment attaches CMDB asset metadata
    const enrichRes = await fetch(`${baseUrl}/api/v1/tickets/enrich`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": TEST_API_KEY
      },
      body: JSON.stringify({
        ticketNumber: "INC-00103",
        title: "VPN certificate expired",
        category: "Network & VPN",
        priority: "High",
        assetTag: "AST-1001",
        createdAt: "2026-12-01T08:00:00.000Z"
      })
    });
    assert.equal(enrichRes.status, 200);
    const enrichBody = await enrichRes.json();
    assert.equal(enrichBody.assetFound, true);
    assert.equal(enrichBody.assetDetails.warrantyStatus, "Active");
    assert.equal(enrichBody.slaDueAt, "2026-12-01T12:00:00.000Z");
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
