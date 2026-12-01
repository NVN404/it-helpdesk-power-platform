/**
 * SLA calculation and support-tier routing rules for IT Helpdesk tickets.
 */

const PRIORITY_SLA_HOURS = {
  Critical: 2,
  High: 4,
  Medium: 24,
  Low: 72
};

const CATEGORY_ROUTING = {
  "Software Access": {
    supportGroup: "Identity & Access Management",
    recommendedTier: "L2",
    requiresApproval: true
  },
  "Hardware & Devices": {
    supportGroup: "Workplace Endpoint Engineering",
    recommendedTier: "L1",
    requiresApproval: false
  },
  "Network & VPN": {
    supportGroup: "Telecom & Network Operations",
    recommendedTier: "L2",
    requiresApproval: false
  },
  "Microsoft 365 & Teams": {
    supportGroup: "M365 Collaboration Support",
    recommendedTier: "L1",
    requiresApproval: false
  },
  "Security Incident": {
    supportGroup: "SecOps Incident Response",
    recommendedTier: "L3",
    requiresApproval: false
  }
};

const DEFAULT_ROUTING = {
  supportGroup: "General Service Desk",
  recommendedTier: "L1",
  requiresApproval: false
};

/**
 * Enriches a ticket payload with deterministic SLA timestamps, tier routing, and risk flags.
 * @param {object} payload
 * @param {string} payload.ticketNumber
 * @param {string} payload.title
 * @param {string} payload.category
 * @param {string} payload.priority
 * @param {string} [payload.assetTag]
 * @param {string} [payload.createdAt]
 * @returns {object}
 */
export function enrichTicket(payload) {
  if (!payload || typeof payload !== "object") {
    throw new Error("Request body must be a JSON object.");
  }

  const { ticketNumber, title, category, priority, assetTag, createdAt } = payload;

  if (!ticketNumber || !title || !category || !priority) {
    throw new Error("Missing required fields: ticketNumber, title, category, priority.");
  }

  const slaHours = PRIORITY_SLA_HOURS[priority];
  if (!slaHours) {
    throw new Error(`Invalid priority '${priority}'. Allowed: ${Object.keys(PRIORITY_SLA_HOURS).join(", ")}.`);
  }

  const baseDate = createdAt ? new Date(createdAt) : new Date();
  if (Number.isNaN(baseDate.getTime())) {
    throw new Error("Invalid createdAt ISO-8601 timestamp.");
  }

  const slaDueAt = new Date(baseDate.getTime() + slaHours * 60 * 60 * 1000).toISOString();
  const routing = CATEGORY_ROUTING[category] ?? DEFAULT_ROUTING;
  const escalationThresholdMinutes = Math.max(15, Math.floor((slaHours * 60) * 0.5));

  return {
    ticketNumber,
    priority,
    category,
    slaHours,
    slaDueAt,
    escalationThresholdMinutes,
    supportGroup: routing.supportGroup,
    recommendedTier: priority === "Critical" ? "L3" : routing.recommendedTier,
    requiresApproval: routing.requiresApproval,
    autoAssignRequired: priority === "High" || priority === "Critical",
    assetTagNormalized: assetTag ? String(assetTag).trim().toUpperCase() : null,
    enrichedAt: new Date().toISOString()
  };
}
