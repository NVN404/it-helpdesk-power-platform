import { IHelpdeskTicket } from "../models/TicketModels";
import { ITicketService } from "./ITicketService";

const now = Date.now();
const hoursFromNow = (h: number): string =>
  new Date(now + h * 3600 * 1000).toISOString();

const MOCK_TICKETS: IHelpdeskTicket[] = [
  {
    id: "1001",
    ticketNumber: "INC-00104",
    title: "Telecom SIP trunk gateway failing TLS handshake",
    category: "Network & VPN",
    priority: "Critical",
    status: "In Progress",
    requesterName: "Ananya Rao",
    assignedAgentName: "Vikram Menon",
    slaDueAt: hoursFromNow(1.2),
    createdAt: hoursFromNow(-0.8)
  },
  {
    id: "1002",
    ticketNumber: "INC-00105",
    title: "Production Power Automate service account token expired",
    category: "Microsoft 365 & Teams",
    priority: "Critical",
    status: "Assigned",
    requesterName: "Rohan Kulkarni",
    assignedAgentName: "Priya Nair",
    slaDueAt: hoursFromNow(-0.4),
    createdAt: hoursFromNow(-2.4)
  },
  {
    id: "1003",
    ticketNumber: "INC-00106",
    title: "Request Power BI Pro + Azure DevOps access for QA lead",
    category: "Software Access",
    priority: "High",
    status: "Pending Approval",
    requesterName: "Meera Krishnan",
    assignedAgentName: "Vikram Menon",
    slaDueAt: hoursFromNow(3.1),
    createdAt: hoursFromNow(-0.9)
  },
  {
    id: "1004",
    ticketNumber: "INC-00107",
    title: "VPN split-tunnel dropping Microsoft Teams voice calls",
    category: "Network & VPN",
    priority: "High",
    status: "New",
    requesterName: "Karthik Iyer",
    assignedAgentName: null,
    slaDueAt: hoursFromNow(2.5),
    createdAt: hoursFromNow(-1.5)
  },
  {
    id: "1005",
    ticketNumber: "INC-00108",
    title: "New hire ThinkPad docking station display flicker",
    category: "Hardware & Devices",
    priority: "Medium",
    status: "Assigned",
    requesterName: "Sneha Patel",
    assignedAgentName: "Arjun Verma",
    slaDueAt: hoursFromNow(18),
    createdAt: hoursFromNow(-6)
  },
  {
    id: "1006",
    ticketNumber: "INC-00109",
    title: "Add shared mailbox alias for APAC billing team",
    category: "Microsoft 365 & Teams",
    priority: "Low",
    status: "New",
    requesterName: "Deepak Joshi",
    assignedAgentName: null,
    slaDueAt: hoursFromNow(64),
    createdAt: hoursFromNow(-8)
  }
];

export class MockTicketService implements ITicketService {
  public async getOpenTickets(maxItems: number): Promise<IHelpdeskTicket[]> {
    return MOCK_TICKETS.slice(0, maxItems);
  }

  public async getCurrentUserDisplayName(): Promise<string> {
    return "Local Workbench User";
  }
}
