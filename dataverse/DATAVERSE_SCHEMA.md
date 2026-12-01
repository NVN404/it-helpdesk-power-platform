# Dataverse Data Model Specification

Publisher Prefix: `cr_` (replace with your chosen solution publisher prefix, e.g., `anv_`, when creating the publisher in `make.powerapps.com`).

---

## Entity-Relationship Overview

```mermaid
erDiagram
    cr_ticketcategory ||--o{ cr_helpdeskticket : "categorizes (1:N)"
    cr_supportagent ||--o{ cr_helpdeskticket : "assigned to (1:N)"
    systemuser ||--o{ cr_helpdeskticket : "requested by (1:N)"
    systemuser ||--o| cr_supportagent : "maps to user (1:1)"
    cr_helpdeskticket ||--o{ cr_flowexecutionlog : "logs automation errors (1:N)"
```

---

## Table 1: Ticket Category (`cr_ticketcategory`)
*Ownership*: Organization | *Primary Name Column*: `cr_name`

| Display Name | Logical Name | Data Type | Required | Notes / Values |
| :--- | :--- | :--- | :--- | :--- |
| Category Name | `cr_name` | Single line of text (100) | Yes | e.g., `Software Access`, `Network & VPN` |
| Default SLA (Hours) | `cr_defaultsla_hours` | Whole Number (Min 1, Max 720) | Yes | Used as fallback if API is unreachable |
| Requires Approval | `cr_requiresapproval` | Yes/No (`Boolean`) | Yes | `Yes` triggers Flow 1 (Manager Approval) |
| Support Group | `cr_supportgroup` | Single line of text (100) | Yes | e.g., `Identity & Access Management` |
| Is Active | `cr_isactive` | Yes/No (`Boolean`) | Yes | Default: `Yes` |

---

## Table 2: Support Agent (`cr_supportagent`)
*Ownership*: User or Team | *Primary Name Column*: `cr_name`

| Display Name | Logical Name | Data Type | Required | Notes / Values |
| :--- | :--- | :--- | :--- | :--- |
| Agent Name | `cr_name` | Single line of text (100) | Yes | Display name shown in queues |
| User Account | `cr_userid` | Lookup (`systemuser`) | Yes | Maps agent record to Entra ID / Dataverse user |
| Email | `cr_email` | Email | Yes | Used for Teams/Outlook notifications |
| Support Tier | `cr_tier` | Choice (Global/Local) | Yes | `1 = L1`, `2 = L2`, `3 = L3` |
| Max Active Tickets | `cr_maxactivetickets` | Whole Number | Yes | Default: `10` |
| Is Available | `cr_isavailable` | Yes/No (`Boolean`) | Yes | `Yes` / `No` (shift/PTO toggle) |

---

## Table 3: Helpdesk Ticket (`cr_helpdeskticket`)
*Ownership*: User or Team (enables User-level RBAC for Employees!) | *Primary Name Column*: `cr_ticketnumber`

| Display Name | Logical Name | Data Type | Required | Notes / Values |
| :--- | :--- | :--- | :--- | :--- |
| Ticket Number | `cr_ticketnumber` | Autonumber | Yes | Format: `INC-{SEQNUM:5}` (e.g., `INC-00101`) |
| Title | `cr_title` | Single line of text (200) | Yes | Short incident/request summary |
| Description | `cr_description` | Multiple lines of text (4000) | Yes | Detailed reproduction steps or business justification |
| Category | `cr_categoryid` | Lookup (`cr_ticketcategory`) | Yes | Delete rule: Restrict |
| Priority | `cr_priority` | Choice | Yes | `1 = Low`, `2 = Medium`, `3 = High`, `4 = Critical` |
| Status | `cr_status` | Choice | Yes | `1 = New`, `2 = Pending Approval`, `3 = Assigned`, `4 = In Progress`, `5 = Resolved`, `6 = Closed` |
| Requester | `cr_requesterid` | Lookup (`systemuser`) | Yes | Defaults to current user in Canvas App |
| Assigned Agent | `cr_assignedagentid` | Lookup (`cr_supportagent`) | Conditional | **Mandatory via Business Rule** when Priority is `High` or `Critical` |
| Approval Status | `cr_approvalstatus` | Choice | No | `1 = Not Required`, `2 = Pending`, `3 = Approved`, `4 = Rejected` |
| SLA Due At | `cr_sladueat` | Date and Time (UTC) | No | Populated by Flow 2 via Custom Connector |
| Escalation Level | `cr_escalationlevel` | Whole Number | No | `0 = None`, `1 = Manager Notified`, `2 = Director Escalation` |
| Asset Tag | `cr_assettag` | Single line of text (50) | No | Validated against CMDB API (e.g., `AST-1001`) |
| Resolution Notes | `cr_resolutionnotes` | Multiple lines of text (4000) | Conditional | Required before moving Status to `Resolved` |

---

## Table 4: Flow Execution Log (`cr_flowexecutionlog`)
*Ownership*: Organization | *Primary Name Column*: `cr_name`

| Display Name | Logical Name | Data Type | Required | Notes / Values |
| :--- | :--- | :--- | :--- | :--- |
| Log Entry ID | `cr_name` | Autonumber | Yes | Format: `LOG-{DATETIMEUTC:yyyyMMdd}-{SEQNUM:4}` |
| Flow Name | `cr_flowname` | Single line of text (150) | Yes | Name of calling Power Automate flow |
| Flow Run ID | `cr_flowrunid` | Single line of text (100) | Yes | `workflow()['run']['name']` for deep-link debugging |
| Related Ticket | `cr_ticketid` | Lookup (`cr_helpdeskticket`) | No | Ticket associated with the run |
| Severity | `cr_severity` | Choice | Yes | `1 = Info`, `2 = Warning`, `3 = Error` |
| Failed Action | `cr_failedaction` | Single line of text (150) | No | Extracted from `result('Scope_Try')` |
| Error Message | `cr_errormessage` | Multiple lines of text (4000) | No | JSON/message diagnostic payload |
| Retry Count | `cr_retrycount` | Whole Number | No | Defaults to `0` |
| Logged At | `cr_loggedat` | Date and Time (UTC) | Yes | `utcNow()` |

---

## Key Dataverse Views (Used by Model-Driven App & Canvas App)
1. **Active High-Priority Queue**: `Status ne Resolved/Closed` AND `Priority in (High, Critical)`, sorted by `SLA Due At ASC`.
2. **Unassigned Triage Queue**: `Assigned Agent is null` AND `Status eq New`, sorted by `Priority DESC, Created On ASC`.
3. **Pending Software Approvals**: `Approval Status eq Pending`, sorted by `Created On ASC`.
4. **Breaching SLA Soon**: `SLA Due At Next 2 Hours` AND `Status not in (Resolved, Closed)`.
