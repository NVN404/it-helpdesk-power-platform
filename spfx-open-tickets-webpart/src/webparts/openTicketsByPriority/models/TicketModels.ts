export type TicketPriority = "Critical" | "High" | "Medium" | "Low";

export type TicketStatus =
  | "New"
  | "Pending Approval"
  | "Assigned"
  | "In Progress"
  | "Resolved"
  | "Closed";

export interface IHelpdeskTicket {
  id: string;
  ticketNumber: string;
  title: string;
  category: string;
  priority: TicketPriority;
  status: TicketStatus;
  requesterName: string;
  assignedAgentName: string | null;
  slaDueAt: string;
  createdAt: string;
}

export interface IPrioritySummary {
  priority: TicketPriority;
  count: number;
  unassignedCount: number;
  breachedCount: number;
}
