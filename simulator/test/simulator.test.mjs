import test from "node:test";
import assert from "node:assert/strict";
import { createSimulatorServer } from "../src/server.mjs";

test("Simulator enforces Dataverse RBAC, Business Rules, Approvals, Escalation, and Error Logging", async () => {
  const server = createSimulatorServer();
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    // 1. Employee RBAC sees only own tickets
    const empRes = await fetch(`${baseUrl}/api/bootstrap?role=Employee`);
    assert.equal(empRes.status, 200);
    const empData = await empRes.json();
    assert.ok(empData.tickets.every((t) => t.requesterEmail === "ananya.rao@anovia-demo.local"));

    // 2. Create Software Access ticket -> triggers Flow 1 (Pending Approval) + Flow 2 (Custom Connector)
    const createRes = await fetch(`${baseUrl}/api/tickets?role=Employee`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: "Need Visio Plan 2 license",
        category: "Software Access",
        priority: "High",
        assetTag: "AST-1001",
        description: "Required for network architecture diagrams."
      })
    });
    assert.equal(createRes.status, 201);
    const created = await createRes.json();
    assert.equal(created.ticket.status, "Pending Approval");
    assert.equal(created.ticket.approvalStatus, "Pending");
    assert.match(created.ticket.assetSummary, /ThinkPad X1 Carbon/);

    // 3. Dataverse Business Rule 1 blocks High-priority ticket moving to In Progress without Assignee
    const ruleFailRes = await fetch(`${baseUrl}/api/tickets/tkt-103?role=Agent`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "In Progress", assignedAgentName: "" })
    });
    assert.equal(ruleFailRes.status, 422);
    const ruleFailBody = await ruleFailRes.json();
    assert.equal(ruleFailBody.rule, "Dataverse Business Rule 1");

    // 4. Simulate Custom Connector 503 failure -> Scope_Catch logs error to cr_flowexecutionlog
    const failFlowRes = await fetch(`${baseUrl}/api/tickets?role=Employee`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: "VPN client crash",
        category: "Network & VPN",
        priority: "High",
        description: "Crashes on launch",
        simulateConnectorFailure: true
      })
    });
    assert.equal(failFlowRes.status, 201);

    const mgrBoot = await (await fetch(`${baseUrl}/api/bootstrap?role=Manager`)).json();
    assert.ok(mgrBoot.logs.some((l) => l.severity === "Error" && l.retryCount === 3));

    // 5. Manager approves software request
    const approveRes = await fetch(`${baseUrl}/api/tickets/${created.ticket.id}/approve?role=Manager`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ outcome: "Approve", comments: "Approved for telecom diagrams" })
    });
    assert.equal(approveRes.status, 200);
    const approved = await approveRes.json();
    assert.equal(approved.ticket.approvalStatus, "Approved");

    // 6. SLA Escalation sweep escalates unpicked High-priority ticket tkt-103 (>30m old)
    const escRes = await fetch(`${baseUrl}/api/flows/escalation-sweep?role=Manager`, { method: "POST" });
    assert.equal(escRes.status, 200);
    const escBody = await escRes.json();
    assert.ok(escBody.escalatedTickets.includes("INC-00103"));
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
