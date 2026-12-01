# Solution Architecture — Enterprise IT Helpdesk & SLA Escalation Platform

## High-Level Architecture

```mermaid
flowchart TB
    subgraph Users["Microsoft 365 Users"]
        EMP["Employee / Requester"]
        AGT["Helpdesk Agent (L1/L2/L3)"]
        MGR["Helpdesk Manager"]
    end

    subgraph Presentation["Presentation Layer"]
        CA["Canvas Power App\n(Employee Portal & Agent Queue)\n+ Reusable Component Library"]
        MDA["Model-Driven Power App\n(IT Operations Hub + BPF)"]
        SPFX["SPFx Web Part (React + TS)\nOpen Tickets by Priority\n(SharePoint Online / Teams)"]
    end

    subgraph Automation["Automation & Integration Layer"]
        PA1["Flow 1: Software Access Approval\n(Dataverse Trigger -> Approvals -> Email/Teams)"]
        PA2["Flow 2: Ticket Triage & SLA Enrichment\n(Calls Custom Connector w/ Retry Policy)"]
        PA3["Flow 3: SLA Escalation Monitor\n(Recurrence 15m -> Child Flow -> Manager Alert)"]
        PA4["Child Flow: Central Error Handler\n(Try/Catch Scope -> Log to Dataverse)"]
        CC["Custom Connector\n(OpenAPI 2.0 / Swagger)"]
        API["Helpdesk Enrichment & Asset REST API\n(Node.js / TypeScript)"]
    end

    subgraph Data["Data & Governance Layer (Dataverse)"]
        T1[("cr_helpdeskticket\nTickets")]
        T2[("cr_ticketcategory\nCategories & SLAs")]
        T3[("cr_supportagent\nAgents & Capacity")]
        T4[("cr_flowexecutionlog\nFlow Audit & Error Logs")]
        SEC["RBAC Security Roles\n+ Business Rules"]
    end

    EMP --> CA
    EMP --> SPFX
    AGT --> CA
    AGT --> MDA
    MGR --> MDA
    MGR --> SPFX

    CA --> Data
    MDA --> Data
    SPFX -- "REST / MS Graph / Mock" --> T1

    T1 --> PA1
    T1 --> PA2
    PA3 --> T1
    PA2 --> CC --> API
    PA1 --> PA4
    PA2 --> PA4
    PA3 --> PA4
    PA4 --> T4
```

---

## Core Design Decisions (Interview Talking Points)

1. **Dual-App Strategy (Canvas + Model-Driven)**:
   - **Canvas App** delivers a consumer-grade, responsive UX for employees submitting tickets and agents triaging queues on desktop or mobile.
   - **Model-Driven App** gives Helpdesk Managers structured views, dashboards, and a **Business Process Flow (BPF)** enforcing `Intake -> Triage & Approval -> Resolution -> Closure` without writing custom UI code.
2. **Defense-in-Depth Validation**:
   - Canvas App UI enforces required fields in Power Fx.
   - **Dataverse Business Rule** enforces *"High or Critical priority tickets must have an Assigned Agent"* at the table/entity level—so even Model-Driven edits, API writes, or Excel imports cannot bypass it.
3. **Production-Grade Power Automate Reliability**:
   - Every critical flow wraps business logic inside a `Scope_Try` / `Scope_Catch` pattern.
   - HTTP/Custom Connector actions use **exponential retry policies** (`count: 3, interval: PT10S`).
   - Failures call a **reusable Child Flow** that parses `result('Scope_Try')` and persists structured diagnostics into `cr_flowexecutionlog` in Dataverse.
4. **Solution-Aware ALM**:
   - All components live inside a single **Dataverse Solution** (`AnoviaITHelpdesk`), using **Environment Variables** (API base URL, Escalation Manager Email, Teams Channel ID) and **Connection References** so deployments move cleanly across **Dev (Unmanaged) -> Test (Managed) -> Prod (Managed)** via GitHub Actions.
