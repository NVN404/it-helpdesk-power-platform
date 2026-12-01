# Dataverse Security Roles & Business Rules

---

## 1. Role-Based Access Control (RBAC) Matrix

Create three custom Security Roles inside the `AnoviaITHelpdesk` solution (copying **Basic User** as the baseline so app access and user-settings privileges are included):

| Table | Privilege | Helpdesk Employee | Helpdesk Agent | Helpdesk Manager |
| :--- | :--- | :--- | :--- | :--- |
| `cr_helpdeskticket` | **Create** | User | Business Unit | Organization |
| `cr_helpdeskticket` | **Read** | User (own tickets only) | Business Unit | Organization |
| `cr_helpdeskticket` | **Write** | User (own open tickets) | Business Unit | Organization |
| `cr_helpdeskticket` | **Delete** | None | None | Organization |
| `cr_helpdeskticket` | **Append / Append To** | User / Organization | Business Unit | Organization |
| `cr_ticketcategory` | **Read** | Organization | Organization | Organization |
| `cr_ticketcategory` | **Create / Write** | None | None | Organization |
| `cr_supportagent` | **Read** | Organization | Organization | Organization |
| `cr_supportagent` | **Create / Write** | None | User (availability only) | Organization |
| `cr_flowexecutionlog` | **Read** | None | None | Organization |
| `cr_flowexecutionlog` | **Create** | None (written by service account / flow owner) | None | Organization |

### Why This Security Design Matters
- **Least Privilege**: Employees can only view and update tickets they created (`User` depth), preventing them from reading another employee's IT/security incident details.
- **Audit Integrity**: Neither Employees nor Agents can delete tickets (`Delete = None`) or tamper with `cr_flowexecutionlog`.
- **Column-Level Security (Optional Enhancement)**: Enable **Column Security Profile** on `cr_escalationlevel` and `cr_approvalstatus` so only Power Automate / Helpdesk Managers can modify approval/escalation state directly.

---

## 2. Dataverse Business Rules

### Business Rule 1: High-Priority Ticket Must Have an Assignee
- **Table**: `cr_helpdeskticket`
- **Scope**: **Entity** (enforced across Canvas App, Model-Driven App, Power Automate, and Dataverse Web API — not just a single form!)
- **Condition**:
  - `(Priority equals "High" OR Priority equals "Critical")`
  - `AND Status does not equal "New"`
  - `AND Assigned Agent does not contain data`
- **Actions (True Branch)**:
  1. **Set Business Required**: `Assigned Agent` = **Business Required**
  2. **Show Error Message** on `Assigned Agent`:
     `"High and Critical priority tickets must have an Assigned Agent before leaving New status."`
- **Actions (Else Branch)**:
  1. **Set Business Required**: `Assigned Agent` = **Not Business Required**

> **Note on "New" Intake**: Allowing `New` status briefly at ticket submission lets employees create a High-priority ticket without knowing which L2/L3 agent is on shift, while immediately blocking an agent or manager from moving the ticket to `Assigned` or `In Progress` without an assignee. If you want strict assignment even at creation (e.g., auto-assigned via Power Fx / Flow), remove the `Status != New` clause!

---

### Business Rule 2: Lock Resolved & Closed Tickets + Require Resolution Notes
- **Table**: `cr_helpdeskticket`
- **Scope**: **All Forms** (Model-Driven Form protection)
- **Condition**: `Status equals "Resolved" OR Status equals "Closed"`
- **Actions (True Branch)**:
  1. **Set Business Required**: `Resolution Notes` = **Business Required**
  2. **Lock** fields: `Title`, `Category`, `Priority`, `Requester`, `Asset Tag`
- **Actions (Else Branch)**:
  1. **Set Business Required**: `Resolution Notes` = **Not Business Required**
  2. **Unlock** fields: `Title`, `Category`, `Priority`, `Requester`, `Asset Tag`
