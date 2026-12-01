import * as React from "react";
import {
  DefaultButton,
  MessageBar,
  MessageBarType,
  Spinner,
  SpinnerSize
} from "@fluentui/react";
import styles from "./OpenTicketsDashboard.module.scss";
import {
  IHelpdeskTicket,
  TicketPriority
} from "../models/TicketModels";
import { ITicketService } from "../services/ITicketService";
import { formatSlaRemaining, summarizeByPriority } from "../utils/ticketStats";

export interface IOpenTicketsDashboardProps {
  title: string;
  maxItems: number;
  isMockMode: boolean;
  ticketService: ITicketService;
}

const PRIORITY_STYLE_MAP: Record<TicketPriority, string> = {
  Critical: styles.critical,
  High: styles.high,
  Medium: styles.medium,
  Low: styles.low
};

const BADGE_STYLE_MAP: Record<TicketPriority, string> = {
  Critical: styles.badgeCritical,
  High: styles.badgeHigh,
  Medium: styles.badgeMedium,
  Low: styles.badgeLow
};

export const OpenTicketsDashboard: React.FC<IOpenTicketsDashboardProps> = ({
  title,
  maxItems,
  isMockMode,
  ticketService
}) => {
  const [tickets, setTickets] = React.useState<IHelpdeskTicket[]>([]);
  const [selectedPriority, setSelectedPriority] = React.useState<
    TicketPriority | "All"
  >("All");
  const [viewerName, setViewerName] = React.useState<string>("");
  const [loading, setLoading] = React.useState<boolean>(true);
  const [error, setError] = React.useState<string | null>(null);

  const loadTickets = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [rows, displayName] = await Promise.all([
        ticketService.getOpenTickets(maxItems),
        ticketService.getCurrentUserDisplayName()
      ]);
      setTickets(rows);
      setViewerName(displayName);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load open tickets."
      );
    } finally {
      setLoading(false);
    }
  }, [maxItems, ticketService]);

  React.useEffect(() => {
    loadTickets();
  }, [loadTickets]);

  const summaries = React.useMemo(
    () => summarizeByPriority(tickets),
    [tickets]
  );

  const visibleTickets = React.useMemo(() => {
    if (selectedPriority === "All") return tickets;
    return tickets.filter((t) => t.priority === selectedPriority);
  }, [tickets, selectedPriority]);

  return (
    <section className={styles.dashboard} aria-label="Open Helpdesk Tickets">
      <div className={styles.header}>
        <div>
          <h2 className={styles.title}>{title}</h2>
          <p className={styles.subtitle}>
            Signed in as {viewerName || "..."} | Source:{" "}
            {isMockMode ? "Local Mock Data" : "Dataverse Web API"}
          </p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          {selectedPriority !== "All" && (
            <DefaultButton
              text="Show All"
              onClick={() => setSelectedPriority("All")}
            />
          )}
          <DefaultButton
            text="Refresh"
            iconProps={{ iconName: "Refresh" }}
            onClick={loadTickets}
            disabled={loading}
          />
        </div>
      </div>

      {isMockMode && (
        <MessageBar messageBarType={MessageBarType.info} isMultiline={false}>
          Running with local mock data. Configure the Dataverse Environment URL
          in web part properties for live data.
        </MessageBar>
      )}

      {error && (
        <MessageBar messageBarType={MessageBarType.error}>{error}</MessageBar>
      )}

      <div className={styles.summaryGrid}>
        {summaries.map((item) => {
          const isActive = selectedPriority === item.priority;
          return (
            <button
              key={item.priority}
              type="button"
              className={`${styles.card} ${PRIORITY_STYLE_MAP[item.priority]} ${
                isActive ? styles.cardActive : ""
              }`}
              onClick={() =>
                setSelectedPriority(isActive ? "All" : item.priority)
              }
            >
              <div className={styles.cardLabel}>{item.priority}</div>
              <div className={styles.cardCount}>{item.count}</div>
              <div className={styles.cardMeta}>
                {item.breachedCount > 0
                  ? `${item.breachedCount} SLA breached`
                  : item.unassignedCount > 0
                  ? `${item.unassignedCount} unassigned`
                  : "On track"}
              </div>
            </button>
          );
        })}
      </div>

      {loading ? (
        <Spinner size={SpinnerSize.medium} label="Loading open tickets..." />
      ) : visibleTickets.length === 0 ? (
        <MessageBar messageBarType={MessageBarType.success}>
          No open tickets match the selected priority filter.
        </MessageBar>
      ) : (
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Ticket</th>
              <th>Subject</th>
              <th>Priority</th>
              <th>Status</th>
              <th>Assigned To</th>
              <th>SLA Status</th>
            </tr>
          </thead>
          <tbody>
            {visibleTickets.map((ticket) => {
              const sla = formatSlaRemaining(ticket.slaDueAt);
              const isHighRiskUnassigned =
                !ticket.assignedAgentName &&
                (ticket.priority === "Critical" || ticket.priority === "High");

              return (
                <tr key={ticket.id}>
                  <td>
                    <strong>{ticket.ticketNumber}</strong>
                  </td>
                  <td>
                    <div>{ticket.title}</div>
                    <small style={{ color: "#605e5c" }}>
                      {ticket.category} · {ticket.requesterName}
                    </small>
                  </td>
                  <td>
                    <span
                      className={`${styles.badge} ${
                        BADGE_STYLE_MAP[ticket.priority]
                      }`}
                    >
                      {ticket.priority}
                    </span>
                  </td>
                  <td>{ticket.status}</td>
                  <td>
                    {ticket.assignedAgentName ? (
                      ticket.assignedAgentName
                    ) : (
                      <span className={styles.unassignedWarn}>
                        {isHighRiskUnassigned
                          ? "Unassigned (Escalation Risk)"
                          : "Unassigned"}
                      </span>
                    )}
                  </td>
                  <td className={sla.isBreached ? styles.slaBreached : ""}>
                    {sla.label}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </section>
  );
};
