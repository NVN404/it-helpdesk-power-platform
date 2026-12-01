/**
 * Local in-memory Dataverse + Power Automate simulation store.
 * Mirrors exact table schemas, RBAC roles, Entity Business Rules,
 * Custom Connector enrichment, Approval flow, SLA Escalation, and Scope_Try/Catch logging.
 */
import { enrichTicket } from "../../connector/api/src/slaEngine.mjs";
import { getAssetByTag } from "../../connector/api/src/assetCatalog.mjs";

const CATEGORIES = [
  { name: "Software Access", defaultSlaHours: 24, requiresApproval: true, supportGroup: "Identity & Access Management" },
  { name: "Hardware & Devices", defaultSlaHours: 48, requiresApproval: false, supportGroup: "Workplace Endpoint Engineering" },
  { name: "Network & VPN", defaultSlaHours: 8, requiresApproval: false, supportGroup: "Telecom & Network Operations" },
  { name: "Microsoft 365 & Teams", defaultSlaHours: 24, requiresApproval: false, supportGroup: "M365 Collaboration Support" },
  { name: "Security Incident", defaultSlaHours: 2, requiresApproval: false, supportGroup: "SecOps Incident Response" }
];

const AGENTS = [
  { id: "agt-1", name: "Vikram Menon", email: "vikram.menon@anovia-demo.local", tier: "L2", isAvailable: true },
  { id: "agt-2", name: "Priya Nair", email: "priya.nair@anovia-demo.local", tier: "L3", isAvailable: true },
  { id: "agt-3", name: "Arjun Verma", email: "arjun.verma@anovia-demo.local", tier: "L1", isAvailable: true },
  { id: "agt-4", name: "Neha Kapoor", email: "neha.kapoor@anovia-demo.local", tier: "L2", isAvailable: false }
];

export function createSimulatorStore() {
  let seq = 104;
  let logSeq = 1;
  const now = Date.now();
  const isoOffset = (mins) => new Date(now + mins * 60_000).toISOString();

  const tickets = [
    {
      id: "tkt-101",
      ticketNumber: "INC-00101",
      title: "Request Power BI Pro + Azure DevOps license",
      description: "Need workspace publishing access for weekly Telecom KPI reporting.",
      category: "Software Access",
      priority: "High",
      status: "Pending Approval",
      requesterEmail: "ananya.rao@anovia-demo.local",
      requesterName: "Ananya Rao",
      assignedAgentName: "Vikram Menon",
      approvalStatus: "Pending",
      slaDueAt: isoOffset(190),
      escalationLevel: 0,
      assetTag: "AST-1002",
      assetSummary: "MacBook Pro 14 M3 (Active)",
      supportGroup: "Identity & Access Management",
      recommendedTier: "L2",
      resolutionNotes: "",
      createdAt: isoOffset(-50)
    },
    {
      id: "tkt-102",
      ticketNumber: "INC-00102",
      title: "Core VPN gateway TLS handshake failure",
      description: "APAC support agents dropping off Cisco AnyConnect every 10 mins.",
      category: "Network & VPN",
      priority: "Critical",
      status: "In Progress",
      requesterEmail: "rohan.k@anovia-demo.local",
      requesterName: "Rohan Kulkarni",
      assignedAgentName: "Priya Nair",
      approvalStatus: "Not Required",
      slaDueAt: isoOffset(75),
      escalationLevel: 0,
      assetTag: "AST-1001",
      assetSummary: "ThinkPad X1 Carbon Gen 12 (Active)",
      supportGroup: "Telecom & Network Operations",
      recommendedTier: "L3",
      resolutionNotes: "",
      createdAt: isoOffset(-45)
    },
    {
      id: "tkt-103",
      ticketNumber: "INC-00103",
      title: "VPN split-tunnel dropping Microsoft Teams voice calls",
      description: "High-priority incident waiting in triage queue for >30 mins.",
      category: "Network & VPN",
      priority: "High",
      status: "New",
      requesterEmail: "ananya.rao@anovia-demo.local",
      requesterName: "Ananya Rao",
      assignedAgentName: null,
      approvalStatus: "Not Required",
      slaDueAt: isoOffset(150),
      escalationLevel: 0,
      assetTag: "AST-1001",
      assetSummary: "ThinkPad X1 Carbon Gen 12 (Active)",
      supportGroup: "Telecom & Network Operations",
      recommendedTier: "L2",
      resolutionNotes: "",
      createdAt: isoOffset(-42)
    },
    {
      id: "tkt-104",
      ticketNumber: "INC-00104",
      title: "Add shared mailbox alias for billing support",
      description: "Please add apac-billing alias to shared M365 support mailbox.",
      category: "Microsoft 365 & Teams",
      priority: "Low",
      status: "New",
      requesterEmail: "deepak.j@anovia-demo.local",
      requesterName: "Deepak Joshi",
      assignedAgentName: null,
      approvalStatus: "Not Required",
      slaDueAt: isoOffset(3900),
      escalationLevel: 0,
      assetTag: "",
      assetSummary: null,
      supportGroup: "M365 Collaboration Support",
      recommendedTier: "L1",
      resolutionNotes: "",
      createdAt: isoOffset(-120)
    }
  ];

  const flowLogs = [
    {
      logId: "LOG-20261201-0001",
      flowName: "HELPDESK - Ticket Triage & Custom Connector Enrichment",
      flowRunId: "08584910293847561029",
      ticketNumber: "INC-00101",
      severity: "Info",
      failedAction: "None",
      message: "Enriched INC-00101 via Custom Connector (/api/v1/tickets/enrich). SLA=4h, Tier=L2.",
      retryCount: 0,
      loggedAt: isoOffset(-50)
    }
  ];

  const notifications = [
    {
      id: "notif-1",
      channel: "Teams (#it-helpdesk-triage)",
      title: "Approval Requested: INC-00101",
      body: "Adaptive Card sent to Helpdesk Manager for Software Access (Power BI Pro + Azure DevOps).",
      createdAt: isoOffset(-50)
    }
  ];

  function addLog({ flowName, ticketNumber = null, severity, failedAction = "None", message, retryCount = 0 }) {
    logSeq += 1;
    const entry = {
      logId: `LOG-20261201-${String(logSeq).padStart(4, "0")}`,
      flowName,
      flowRunId: `run-${Math.random().toString(36).slice(2, 10)}`,
      ticketNumber,
      severity,
      failedAction,
      message,
      retryCount,
      loggedAt: new Date().toISOString()
    };
    flowLogs.unshift(entry);
    return entry;
  }

  function addNotification({ channel, title, body }) {
    const item = {
      id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      channel,
      title,
      body,
      createdAt: new Date().toISOString()
    };
    notifications.unshift(item);
    return item;
  }

  function listTickets(role, currentUserEmail = "ananya.rao@anovia-demo.local") {
    // Mirrors Dataverse RBAC: Employee sees only User-owned rows; Agent/Manager see all
    if (role === "Employee") {
      return tickets.filter((t) => t.requesterEmail === currentUserEmail);
    }
    return [...tickets];
  }

  function createTicket({ title, description, category, priority, assetTag, requesterName, requesterEmail, simulateConnectorFailure }) {
    if (!title?.trim() || !description?.trim() || !category || !priority) {
      return { ok: false, status: 400, error: "Title, Category, Priority, and Description are required." };
    }

    const catMeta = CATEGORIES.find((c) => c.name === category);
    if (!catMeta) {
      return { ok: false, status: 400, error: `Unknown category '${category}'.` };
    }

    seq += 1;
    const ticketNumber = `INC-${String(seq).padStart(5, "0")}`;
    const createdAt = new Date().toISOString();

    let slaDueAt = new Date(Date.now() + catMeta.defaultSlaHours * 3600_000).toISOString();
    let supportGroup = catMeta.supportGroup;
    let recommendedTier = priority === "Critical" ? "L3" : "L1";
    let assetSummary = null;

    // Flow 2: Custom Connector Enrichment with Scope_Try / Scope_Catch simulation
    if (simulateConnectorFailure) {
      addLog({
        flowName: "HELPDESK - Ticket Triage & Custom Connector Enrichment",
        ticketNumber,
        severity: "Error",
        failedAction: "EnrichTicket (Custom Connector)",
        message: "HTTP 503 Service Unavailable after 3 exponential retries (PT10S). Caught by Scope_Catch -> Child Error Logger; applied fallback Dataverse Category SLA.",
        retryCount: 3
      });
      addNotification({
        channel: "Outlook (Platform Admin Alert)",
        title: `[FLOW ERROR] Enrichment failed for ${ticketNumber}`,
        body: "Scope_Catch logged diagnostic payload to cr_flowexecutionlog and applied fallback SLA."
      });
    } else {
      const enriched = enrichTicket({
        ticketNumber,
        title: title.trim(),
        category,
        priority,
        assetTag: assetTag?.trim() || undefined,
        createdAt
      });
      slaDueAt = enriched.slaDueAt;
      supportGroup = enriched.supportGroup;
      recommendedTier = enriched.recommendedTier;

      const asset = enriched.assetTagNormalized ? getAssetByTag(enriched.assetTagNormalized) : null;
      if (asset) {
        assetSummary = `${asset.model} (${asset.warrantyStatus})`;
      }

      addLog({
        flowName: "HELPDESK - Ticket Triage & Custom Connector Enrichment",
        ticketNumber,
        severity: "Info",
        message: `Enriched via Custom Connector: SLA=${enriched.slaHours}h, Group=${supportGroup}, Tier=${recommendedTier}.`
      });
      addNotification({
        channel: "Teams (#it-helpdesk-triage)",
        title: `New ${priority} Ticket: ${ticketNumber}`,
        body: `${title.trim()} | Routed to ${supportGroup} (${recommendedTier}) | SLA due ${slaDueAt}`
      });
    }

    const newTicket = {
      id: `tkt-${seq}`,
      ticketNumber,
      title: title.trim(),
      description: description.trim(),
      category,
      priority,
      status: catMeta.requiresApproval ? "Pending Approval" : "New",
      requesterEmail: requesterEmail || "ananya.rao@anovia-demo.local",
      requesterName: requesterName || "Ananya Rao",
      assignedAgentName: null,
      approvalStatus: catMeta.requiresApproval ? "Pending" : "Not Required",
      slaDueAt,
      escalationLevel: 0,
      assetTag: assetTag ? assetTag.trim().toUpperCase() : "",
      assetSummary,
      supportGroup,
      recommendedTier,
      resolutionNotes: "",
      createdAt
    };

    tickets.unshift(newTicket);

    if (catMeta.requiresApproval) {
      addNotification({
        channel: "Teams & Outlook (Approvals)",
        title: `Approval Required: ${ticketNumber}`,
        body: `${newTicket.requesterName} requested ${category}. Waiting for Manager approval.`
      });
    }

    return { ok: true, status: 201, ticket: newTicket };
  }

  function updateTicket(id, updates, role) {
    const ticket = tickets.find((t) => t.id === id);
    if (!ticket) {
      return { ok: false, status: 404, error: "Ticket not found." };
    }

    if (role === "Employee") {
      return { ok: false, status: 403, error: "RBAC Denied: Employee role cannot triage or reassign queue tickets." };
    }

    const nextPriority = updates.priority ?? ticket.priority;
    const nextStatus = updates.status ?? ticket.status;
    const nextAssignee =
      updates.assignedAgentName !== undefined ? updates.assignedAgentName || null : ticket.assignedAgentName;
    const nextNotes =
      updates.resolutionNotes !== undefined ? String(updates.resolutionNotes) : ticket.resolutionNotes;

    // Dataverse Entity Business Rule 1: High/Critical leaving New must have Assigned Agent
    if ((nextPriority === "High" || nextPriority === "Critical") && nextStatus !== "New" && !nextAssignee) {
      return {
        ok: false,
        status: 422,
        rule: "Dataverse Business Rule 1",
        error: "High and Critical priority tickets must have an Assigned Agent before leaving New status."
      };
    }

    // Dataverse Business Rule 2: Resolved/Closed requires Resolution Notes
    if ((nextStatus === "Resolved" || nextStatus === "Closed") && !nextNotes.trim()) {
      return {
        ok: false,
        status: 422,
        rule: "Dataverse Business Rule 2",
        error: "Resolution Notes are required before marking a ticket Resolved or Closed."
      };
    }

    ticket.priority = nextPriority;
    ticket.status = nextStatus;
    ticket.assignedAgentName = nextAssignee;
    ticket.resolutionNotes = nextNotes.trim();

    return { ok: true, status: 200, ticket };
  }

  function decideApproval(id, outcome, comments, role) {
    if (role !== "Manager") {
      return { ok: false, status: 403, error: "RBAC Denied: Only Helpdesk Manager can approve/reject requests." };
    }
    const ticket = tickets.find((t) => t.id === id);
    if (!ticket) {
      return { ok: false, status: 404, error: "Ticket not found." };
    }
    if (ticket.approvalStatus !== "Pending") {
      return { ok: false, status: 400, error: "Ticket does not have a pending approval." };
    }

    if (outcome === "Approve") {
      ticket.approvalStatus = "Approved";
      ticket.status = ticket.assignedAgentName ? "Assigned" : "New";
      addNotification({
        channel: "Outlook & Teams (Requester)",
        title: `Approved: ${ticket.ticketNumber}`,
        body: `Software/special request approved by Helpdesk Manager. ${comments || ""}`.trim()
      });
      addLog({
        flowName: "HELPDESK - Software & Special Request Approval",
        ticketNumber: ticket.ticketNumber,
        severity: "Info",
        message: `Approval completed with outcome=Approve.`
      });
    } else {
      ticket.approvalStatus = "Rejected";
      ticket.status = "Closed";
      ticket.resolutionNotes = `Rejected by Manager: ${comments || "No business justification provided."}`;
      addNotification({
        channel: "Outlook (Requester)",
        title: `Rejected: ${ticket.ticketNumber}`,
        body: ticket.resolutionNotes
      });
      addLog({
        flowName: "HELPDESK - Software & Special Request Approval",
        ticketNumber: ticket.ticketNumber,
        severity: "Info",
        message: `Approval completed with outcome=Reject.`
      });
    }

    return { ok: true, status: 200, ticket };
  }

  function runSlaEscalationSweep() {
    const cutoff = Date.now() - 30 * 60_000;
    const escalated = [];

    for (const ticket of tickets) {
      const isHighRisk = ticket.priority === "High" || ticket.priority === "Critical";
      const isUnpicked = ticket.status === "New" && ticket.escalationLevel === 0;
      const isOverdueTriage = new Date(ticket.createdAt).getTime() < cutoff;

      if (isHighRisk && isUnpicked && isOverdueTriage) {
        ticket.escalationLevel = 1;
        escalated.push(ticket.ticketNumber);
        addNotification({
          channel: "Teams & Outlook (Manager Escalation)",
          title: `[ESCALATION] ${ticket.ticketNumber} unpicked >30 mins`,
          body: `${ticket.priority} ticket "${ticket.title}" is still New without an agent.`
        });
        addLog({
          flowName: "HELPDESK - SLA Escalation Monitor",
          ticketNumber: ticket.ticketNumber,
          severity: "Warning",
          message: `Escalated ${ticket.ticketNumber} (Escalation Level -> 1) after >30m in New status.`
        });
      }
    }

    return { escalatedCount: escalated.length, escalatedTickets: escalated };
  }

  return {
    getMetadata: () => ({ categories: CATEGORIES, agents: AGENTS }),
    listTickets,
    createTicket,
    updateTicket,
    decideApproval,
    runSlaEscalationSweep,
    listLogs: () => [...flowLogs],
    listNotifications: () => [...notifications]
  };
}
