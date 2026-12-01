const state = {
  role: "Agent",
  metadata: { categories: [], agents: [] },
  tickets: [],
  logs: [],
  notifications: [],
  spfxFilter: "All",
  selectedBpfTicketId: null
};

function showToast(msg, isError = false) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.className = `toast ${isError ? "err" : "ok"}`;
  setTimeout(() => {
    el.className = "toast hidden";
  }, 4500);
}

function formatSla(iso) {
  const mins = Math.round((new Date(iso).getTime() - Date.now()) / 60000);
  if (mins < 0) return { text: `Breached ${Math.abs(mins)}m ago`, breached: true };
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return { text: h > 0 ? `${h}h ${m}m left` : `${m}m left`, breached: false };
}

async function api(url, options = {}) {
  const sep = url.includes("?") ? "&" : "?";
  const res = await fetch(`${url}${sep}role=${encodeURIComponent(state.role)}`, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

async function refresh() {
  const data = await api("/api/bootstrap");
  state.metadata = data.metadata;
  state.tickets = data.tickets;
  state.logs = data.logs;
  state.notifications = data.notifications;
  if (!state.selectedBpfTicketId && state.tickets.length) {
    state.selectedBpfTicketId = state.tickets[0].id;
  }
  renderAll();
}

function renderCategories() {
  const select = document.getElementById("catSelect");
  if (select.options.length === 0) {
    state.metadata.categories.forEach((c) => {
      const opt = document.createElement("option");
      opt.value = c.name;
      opt.textContent = `${c.name}${c.requiresApproval ? " (Requires Approval)" : ""}`;
      select.appendChild(opt);
    });
  }
}

function renderQueue() {
  document.getElementById("queueCount").textContent = String(state.tickets.length);
  const list = document.getElementById("ticketQueueList");
  list.innerHTML = "";

  if (!state.tickets.length) {
    list.innerHTML = `<p class="hint">No tickets visible for role <strong>${state.role}</strong>.</p>`;
    return;
  }

  state.tickets.forEach((t) => {
    const sla = formatSla(t.slaDueAt);
    const box = document.createElement("div");
    box.className = "ticket-box";

    const agentOptions = [
      `<option value="">-- Unassigned --</option>`,
      ...state.metadata.agents.map(
        (a) =>
          `<option value="${a.name}" ${t.assignedAgentName === a.name ? "selected" : ""}>${a.name} (${a.tier})</option>`
      )
    ].join("");

    const statuses = ["New", "Pending Approval", "Assigned", "In Progress", "Resolved", "Closed"];
    const statusOptions = statuses
      .map((s) => `<option value="${s}" ${t.status === s ? "selected" : ""}>${s}</option>`)
      .join("");

    const priorities = ["Low", "Medium", "High", "Critical"];
    const priorityOptions = priorities
      .map((p) => `<option value="${p}" ${t.priority === p ? "selected" : ""}>${p}</option>`)
      .join("");

    box.innerHTML = `
      <div class="row-between">
        <div>
          <strong>${t.ticketNumber}</strong> — ${t.title}
          <div style="font-size:12px;color:#605e5c;margin-top:2px;">
            ${t.category} · Requester: ${t.requesterName} · Group: ${t.supportGroup} (${t.recommendedTier})
            ${t.assetSummary ? ` · Asset: ${t.assetSummary}` : ""}
          </div>
        </div>
        <div>
          <span class="pill pill-${t.priority}">${t.priority}</span>
          ${t.escalationLevel > 0 ? `<span class="pill pill-Error">Escalated L${t.escalationLevel}</span>` : ""}
        </div>
      </div>
      <div style="font-size:12px;margin-top:6px;color:${sla.breached ? "#a4262c" : "#605e5c"}">
        Status: <strong>${t.status}</strong> · Approval: <strong>${t.approvalStatus}</strong> · SLA: <strong>${sla.text}</strong>
      </div>
      ${
        state.role === "Employee"
          ? ""
          : `<div class="ticket-controls">
              <select class="inline-select" data-field="priority">${priorityOptions}</select>
              <select class="inline-select" data-field="status">${statusOptions}</select>
              <select class="inline-select" data-field="assignee">${agentOptions}</select>
              <input class="inline-select" data-field="notes" placeholder="Resolution notes..." value="${t.resolutionNotes || ""}" />
              <button class="btn-primary" data-save="${t.id}">Save (Dataverse Patch)</button>
            </div>`
      }
    `;

    const saveBtn = box.querySelector(`[data-save="${t.id}"]`);
    if (saveBtn) {
      saveBtn.addEventListener("click", async () => {
        const priority = box.querySelector(`[data-field="priority"]`).value;
        const status = box.querySelector(`[data-field="status"]`).value;
        const assignedAgentName = box.querySelector(`[data-field="assignee"]`).value;
        const resolutionNotes = box.querySelector(`[data-field="notes"]`).value;

        try {
          await api(`/api/tickets/${t.id}`, {
            method: "PATCH",
            body: JSON.stringify({ priority, status, assignedAgentName, resolutionNotes })
          });
          showToast(`Updated ${t.ticketNumber} in Dataverse.`);
          await refresh();
        } catch (err) {
          showToast(err.message, true);
        }
      });
    }

    list.appendChild(box);
  });
}

function renderAutomate() {
  const approvalsEl = document.getElementById("approvalsList");
  const pending = state.tickets.filter((t) => t.approvalStatus === "Pending");
  approvalsEl.innerHTML = pending.length
    ? ""
    : `<p class="hint">No pending Software/Special Request approvals right now.</p>`;

  pending.forEach((t) => {
    const card = document.createElement("div");
    card.className = "ticket-box";
    card.innerHTML = `
      <div><strong>${t.ticketNumber}</strong>: ${t.title}</div>
      <div style="font-size:12px;color:#605e5c;margin:4px 0 8px;">Requester: ${t.requesterName} · ${t.description}</div>
      <div style="display:flex;gap:8px;">
        <button class="btn-success" data-act="Approve">Approve</button>
        <button class="btn-danger" data-act="Reject">Reject</button>
      </div>
    `;
    card.querySelectorAll("button").forEach((btn) => {
      btn.addEventListener("click", async () => {
        try {
          await api(`/api/tickets/${t.id}/approve`, {
            method: "POST",
            body: JSON.stringify({ outcome: btn.dataset.act, comments: `${btn.dataset.act}d via Teams Adaptive Card` })
          });
          showToast(`Approval ${btn.dataset.act}d for ${t.ticketNumber}.`);
          await refresh();
        } catch (err) {
          showToast(err.message, true);
        }
      });
    });
    approvalsEl.appendChild(card);
  });

  const notifEl = document.getElementById("notificationsList");
  notifEl.innerHTML = state.notifications
    .slice(0, 6)
    .map(
      (n) => `<div class="log-box"><strong>${n.channel}</strong> — ${n.title}<div style="font-size:12px;color:#605e5c;">${n.body}</div></div>`
    )
    .join("");

  const logsEl = document.getElementById("flowLogsList");
  logsEl.innerHTML = state.logs
    .map(
      (l) => `
      <div class="log-box">
        <div class="row-between">
          <strong>${l.logId} (${l.ticketNumber || "System"})</strong>
          <span class="pill pill-${l.severity}">${l.severity}</span>
        </div>
        <div style="font-size:12px;margin-top:4px;"><strong>${l.flowName}</strong></div>
        <div style="font-size:12px;color:#605e5c;margin-top:2px;">
          Action: ${l.failedAction} · Retries: ${l.retryCount}<br/>
          ${l.message}
        </div>
      </div>`
    )
    .join("");
}

function renderSpfx() {
  const openTickets = state.tickets.filter((t) => t.status !== "Resolved" && t.status !== "Closed");
  const priorities = ["Critical", "High", "Medium", "Low"];
  const grid = document.getElementById("spfxSummaryGrid");

  grid.innerHTML = priorities
    .map((p) => {
      const items = openTickets.filter((t) => t.priority === p);
      const unassigned = items.filter((t) => !t.assignedAgentName).length;
      const breached = items.filter((t) => formatSla(t.slaDueAt).breached).length;
      const meta = breached > 0 ? `${breached} SLA breached` : unassigned > 0 ? `${unassigned} unassigned` : "On track";
      return `
        <button class="summary-card border-${p} ${state.spfxFilter === p ? "active" : ""}" data-prio="${p}">
          <div style="font-size:11px;font-weight:700;color:#605e5c;text-transform:uppercase;">${p}</div>
          <div style="font-size:26px;font-weight:700;margin:4px 0;">${items.length}</div>
          <div style="font-size:11px;color:#a4262c;">${meta}</div>
        </button>`;
    })
    .join("");

  grid.querySelectorAll("[data-prio]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.spfxFilter = state.spfxFilter === btn.dataset.prio ? "All" : btn.dataset.prio;
      renderSpfx();
    });
  });

  const clearBtn = document.getElementById("spfxClearFilter");
  clearBtn.classList.toggle("hidden", state.spfxFilter === "All");

  const visible = state.spfxFilter === "All" ? openTickets : openTickets.filter((t) => t.priority === state.spfxFilter);
  document.getElementById("spfxTableBody").innerHTML = visible
    .map((t) => {
      const sla = formatSla(t.slaDueAt);
      return `
        <tr>
          <td><strong>${t.ticketNumber}</strong></td>
          <td>${t.title}<br/><small style="color:#605e5c">${t.category} · ${t.requesterName}</small></td>
          <td><span class="pill pill-${t.priority}">${t.priority}</span></td>
          <td>${t.status}</td>
          <td>${t.assignedAgentName || `<span style="color:#ca5010;font-weight:600;">Unassigned</span>`}</td>
          <td style="color:${sla.breached ? "#a4262c" : "inherit"};font-weight:${sla.breached ? 600 : 400};">${sla.text}</td>
        </tr>`;
    })
    .join("");
}

function renderBpf() {
  const select = document.getElementById("bpfTicketSelect");
  select.innerHTML = state.tickets
    .map((t) => `<option value="${t.id}" ${t.id === state.selectedBpfTicketId ? "selected" : ""}>${t.ticketNumber} — ${t.title}</option>`)
    .join("");

  const ticket = state.tickets.find((t) => t.id === select.value) || state.tickets[0];
  const container = document.getElementById("bpfPipeline");
  if (!ticket) {
    container.innerHTML = `<p class="hint">No tickets available.</p>`;
    return;
  }

  const stageIndex =
    ticket.status === "New" || ticket.status === "Pending Approval"
      ? 1
      : ticket.status === "Assigned" || ticket.status === "In Progress"
      ? 2
      : ticket.status === "Resolved"
      ? 3
      : 3;

  const stages = [
    { name: "1. Intake", detail: `Category: ${ticket.category} · Priority: ${ticket.priority}` },
    { name: "2. Triage & Approval", detail: `Approval: ${ticket.approvalStatus} · Agent: ${ticket.assignedAgentName || "Pending"}` },
    { name: "3. Investigation & Resolution", detail: `Status: ${ticket.status}` },
    { name: "4. Closure", detail: ticket.status === "Closed" ? "Closed & Audited" : "Awaiting final closure" }
  ];

  container.innerHTML = stages
    .map((s, idx) => {
      const cls = idx < stageIndex ? "done" : idx === stageIndex ? "current" : "";
      return `<div class="bpf-stage ${cls}"><strong>${s.name}</strong><div style="font-size:12px;margin-top:6px;">${s.detail}</div></div>`;
    })
    .join("");
}

function renderAll() {
  renderCategories();
  renderQueue();
  renderAutomate();
  renderSpfx();
  renderBpf();
}

// Event bindings
document.querySelectorAll(".tab").forEach((tabBtn) => {
  tabBtn.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((b) => b.classList.remove("active"));
    tabBtn.classList.add("active");
    document.querySelectorAll(".panel").forEach((p) => p.classList.add("hidden"));
    document.getElementById(`tab-${tabBtn.dataset.tab}`).classList.remove("hidden");
  });
});

document.getElementById("roleSelect").addEventListener("change", async (e) => {
  state.role = e.target.value;
  await refresh();
});

document.getElementById("createTicketForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const fd = new FormData(e.target);
  try {
    const res = await api("/api/tickets", {
      method: "POST",
      body: JSON.stringify({
        title: fd.get("title"),
        category: fd.get("category"),
        priority: fd.get("priority"),
        assetTag: fd.get("assetTag"),
        description: fd.get("description"),
        simulateConnectorFailure: fd.get("simulateConnectorFailure") === "on"
      })
    });
    e.target.reset();
    showToast(`Created ${res.ticket.ticketNumber} (${res.ticket.status}).`);
    await refresh();
  } catch (err) {
    showToast(err.message, true);
  }
});

document.getElementById("runEscalationBtn").addEventListener("click", async () => {
  try {
    const res = await api("/api/flows/escalation-sweep", { method: "POST" });
    showToast(
      res.escalatedCount > 0
        ? `Escalated ${res.escalatedCount} ticket(s): ${res.escalatedTickets.join(", ")}`
        : "No unpicked High/Critical tickets past 30m threshold."
    );
    await refresh();
  } catch (err) {
    showToast(err.message, true);
  }
});

document.getElementById("spfxClearFilter").addEventListener("click", () => {
  state.spfxFilter = "All";
  renderSpfx();
});

document.getElementById("bpfTicketSelect").addEventListener("change", (e) => {
  state.selectedBpfTicketId = e.target.value;
  renderBpf();
});

refresh();
