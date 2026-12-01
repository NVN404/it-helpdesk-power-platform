import { WebPartContext } from "@microsoft/sp-webpart-base";
import { AadHttpClient, HttpClientResponse } from "@microsoft/sp-http";
import {
  IHelpdeskTicket,
  TicketPriority,
  TicketStatus
} from "../models/TicketModels";
import { ITicketService } from "./ITicketService";

interface IDataverseTicketRow {
  cr_helpdeskticketid: string;
  cr_ticketnumber: string;
  cr_title: string;
  "cr_categoryid@OData.Community.Display.V1.FormattedValue"?: string;
  "cr_priority@OData.Community.Display.V1.FormattedValue"?: string;
  "cr_status@OData.Community.Display.V1.FormattedValue"?: string;
  "cr_requesterid@OData.Community.Display.V1.FormattedValue"?: string;
  "cr_assignedagentid@OData.Community.Display.V1.FormattedValue"?: string;
  cr_sladueat: string;
  createdon: string;
}

/**
 * Queries live Dataverse Web API (v9.2) using Entra ID AadHttpClient
 * and resolves current M365 user context via Microsoft Graph.
 */
export class DataverseTicketService implements ITicketService {
  private readonly context: WebPartContext;
  private readonly dataverseOrgUrl: string;

  constructor(context: WebPartContext, dataverseOrgUrl: string) {
    this.context = context;
    this.dataverseOrgUrl = dataverseOrgUrl.replace(/\/+$/, "");
  }

  public async getCurrentUserDisplayName(): Promise<string> {
    try {
      const graphClient = await this.context.msGraphClientFactory.getClient("3");
      const me = await graphClient.api("/me").select("displayName").get();
      return me?.displayName || this.context.pageContext.user.displayName;
    } catch {
      return this.context.pageContext.user.displayName;
    }
  }

  public async getOpenTickets(maxItems: number): Promise<IHelpdeskTicket[]> {
    const client = await this.context.aadHttpClientFactory.getClient(
      this.dataverseOrgUrl
    );

    // Filter out Resolved (5) and Closed (6) option-set values
    const select =
      "cr_helpdeskticketid,cr_ticketnumber,cr_title,cr_sladueat,createdon,_cr_categoryid_value,_cr_requesterid_value,_cr_assignedagentid_value,cr_priority,cr_status";
    const filter = "cr_status ne 5 and cr_status ne 6";
    const endpoint = `${this.dataverseOrgUrl}/api/data/v9.2/cr_helpdesktickets?$select=${select}&$filter=${encodeURIComponent(
      filter
    )}&$orderby=cr_priority desc,cr_sladueat asc&$top=${maxItems}`;

    const response: HttpClientResponse = await client.get(
      endpoint,
      AadHttpClient.configurations.v1,
      {
        headers: {
          Prefer: 'odata.include-annotations="OData.Community.Display.V1.FormattedValue"'
        }
      }
    );

    if (!response.ok) {
      throw new Error(
        `Dataverse query failed (${response.status} ${response.statusText})`
      );
    }

    const data: { value: IDataverseTicketRow[] } = await response.json();

    return (data.value || []).map((row) => ({
      id: row.cr_helpdeskticketid,
      ticketNumber: row.cr_ticketnumber,
      title: row.cr_title,
      category:
        row["cr_categoryid@OData.Community.Display.V1.FormattedValue"] ||
        "General",
      priority: (row[
        "cr_priority@OData.Community.Display.V1.FormattedValue"
      ] || "Medium") as TicketPriority,
      status: (row["cr_status@OData.Community.Display.V1.FormattedValue"] ||
        "New") as TicketStatus,
      requesterName:
        row["cr_requesterid@OData.Community.Display.V1.FormattedValue"] ||
        "Employee",
      assignedAgentName:
        row["cr_assignedagentid@OData.Community.Display.V1.FormattedValue"] ||
        null,
      slaDueAt: row.cr_sladueat,
      createdAt: row.createdon
    }));
  }
}
