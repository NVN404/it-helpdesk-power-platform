# Model-Driven App Specification — IT Helpdesk Operations Hub

**App Name**: `IT Helpdesk Operations Hub`  
**Audience**: Helpdesk Agents & Helpdesk Managers (L2/L3 Operations)

---

## 1. SiteMap Navigation Structure

- **Area: Operations**
  - **Group: Ticket Management**
    - `Helpdesk Tickets` (`cr_helpdeskticket`) — Default View: *Active High-Priority Queue*
    - `Open Dashboard` (Model-Driven Dashboard with 4 charts: *Open Tickets by Priority*, *Tickets by Category*, *Agent Workload*, *SLA Breaches*)
- **Area: Administration** (Security Role: Helpdesk Manager only)
  - **Group: Configuration**
    - `Ticket Categories` (`cr_ticketcategory`)
    - `Support Agents` (`cr_supportagent`)
  - **Group: Observability**
    - `Flow Execution Logs` (`cr_flowexecutionlog`)

---

## 2. Main Form Design (`cr_helpdeskticket`)

- **Header**: `Ticket Number` (read-only), `Priority`, `Status`, `Assigned Agent`
- **Tab 1 — Summary & Triage** (2 columns):
  - *Left Column*: `Title`, `Category`, `Requester`, `Asset Tag`, `Description`
  - *Right Column*: `SLA Due At`, `Approval Status`, `Escalation Level`, `Resolution Notes`
- **Tab 2 — Automation & Audit**:
  - Subgrid: `Flow Execution Logs` filtered by `Related Ticket = Current Record`

---

## 3. Business Process Flow (`bpf_ticketlifecycle`)

Enforces consistent ITIL-style ticket progression across all agents:

1. **Stage 1: Intake**
   - Required steps: `Title`, `Category`, `Priority`, `Requester`
2. **Stage 2: Triage & Approval**
   - Required steps: `Assigned Agent` (for High/Critical), `Approval Status` (if Category requires approval)
3. **Stage 3: Investigation & Resolution**
   - Required steps: `Status` (`In Progress` -> `Resolved`), `Resolution Notes`
4. **Stage 4: Closure**
   - Required steps: `Status` = `Closed`
