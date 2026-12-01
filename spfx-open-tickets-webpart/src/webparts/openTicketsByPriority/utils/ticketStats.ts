import {
  IHelpdeskTicket,
  IPrioritySummary,
  TicketPriority
} from "../models/TicketModels";

export const PRIORITY_ORDER: TicketPriority[] = [
  "Critical",
  "High",
  "Medium",
  "Low"
];

/**
 * Computes per-priority ticket counts, unassigned high-risk items, and SLA breaches.
 */
export function summarizeByPriority(
  tickets: IHelpdeskTicket[],
  now: Date = new Date()
): IPrioritySummary[] {
  const nowMs = now.getTime();

  return PRIORITY_ORDER.map((priority) => {
    const matching = tickets.filter((t) => t.priority === priority);
    const unassignedCount = matching.filter((t) => !t.assignedAgentName).length;
    const breachedCount = matching.filter(
      (t) => new Date(t.slaDueAt).getTime() < nowMs
    ).length;

    return {
      priority,
      count: matching.length,
      unassignedCount,
      breachedCount
    };
  });
}

/**
 * Formats remaining or overdue SLA time into a human-readable badge string.
 */
export function formatSlaRemaining(slaDueAt: string, now: Date = new Date()): {
  label: string;
  isBreached: boolean;
} {
  const diffMinutes = Math.round(
    (new Date(slaDueAt).getTime() - now.getTime()) / 60000
  );

  if (diffMinutes < 0) {
    const overdueMins = Math.abs(diffMinutes);
    const hours = Math.floor(overdueMins / 60);
    const mins = overdueMins % 60;
    return {
      label: hours > 0 ? `Breached ${hours}h ${mins}m ago` : `Breached ${mins}m ago`,
      isBreached: true
    };
  }

  const hours = Math.floor(diffMinutes / 60);
  const mins = diffMinutes % 60;
  return {
    label: hours > 0 ? `${hours}h ${mins}m left` : `${mins}m left`,
    isBreached: false
  };
}
