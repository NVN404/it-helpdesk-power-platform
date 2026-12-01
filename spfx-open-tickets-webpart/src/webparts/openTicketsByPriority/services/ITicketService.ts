import { IHelpdeskTicket } from "../models/TicketModels";

export interface ITicketService {
  getOpenTickets(maxItems: number): Promise<IHelpdeskTicket[]>;
  getCurrentUserDisplayName(): Promise<string>;
}
