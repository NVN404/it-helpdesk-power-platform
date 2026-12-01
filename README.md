# Enterprise IT Helpdesk & SLA Escalation Platform
### Microsoft Power Platform (Canvas, Model-Driven, Dataverse, Power Automate) + Custom Connector + SPFx (React/TypeScript) + ALM

> **Built for enterprise service-desk operations** — end-to-end IT ticketing, software access approvals, SLA breach escalations, centralized flow error logging, REST API enrichment, SharePoint priority visibility, and solution-aware CI/CD.

---

## Architecture

```
Employee / Agent / Manager
   ├── Canvas Power App (+ Component Library) ──┐
   ├── Model-Driven App (+ 4-Stage BPF) ────────┼──▶ Microsoft Dataverse (RBAC + Entity Business Rules)
   └── SPFx Web Part (React + TypeScript) ──────┘         │
                                                          ▼
                                              Power Automate Cloud Flows
                                         (Approvals · SLA Escalations · Try/Catch Child Logger)
                                                          │
                                                          ▼
                                       OpenAPI 2.0 Custom Connector ──▶ Helpdesk Enrichment REST API
```

Read the full architecture breakdown in [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md).

---

## Live Preview (Interactive Workbench)

### 1. Canvas App — Employee Intake, Custom Connector CMDB Enrichment & Agent Triage
![Canvas App Portal and Queue](./docs/screenshots/tab1-canvas-app.png)

### 2. Power Automate — Approvals, SLA Escalation Sweep & Flow Execution Logs (`cr_flowexecutionlog`)
![Power Automate Approvals and Logs](./docs/screenshots/tab2-power-automate.png)

### 3. SPFx Web Part (React + TypeScript) — Open Tickets by Priority
![SPFx Web Part Open Tickets by Priority](./docs/screenshots/tab3-spfx-webpart.png)

### 4. Model-Driven App — 4-Stage Business Process Flow (`bpf_ticketlifecycle`)
![Model-Driven Business Process Flow](./docs/screenshots/tab4-model-driven-bpf.png)

---

## What Is Included in This Repository

| Capability | Implementation | Location |
| :--- | :--- | :--- |
| **Dataverse Data Model & RBAC** | 4 relational tables (`cr_helpdeskticket`, `cr_ticketcategory`, `cr_supportagent`, `cr_flowexecutionlog`), 3 Security Roles, 2 Business Rules, CSV seed data | [`dataverse/`](./dataverse/DATAVERSE_SCHEMA.md) |
| **Canvas App & Component Library** | Employee intake, Agent triage queue, SLA countdown, `IfError()` handling, 3 reusable components (`cmpHeaderBar`, `cmpPriorityPill`, `cmpConfirmDialog`) | [`power-apps/CANVAS_APP_SPEC.md`](./power-apps/CANVAS_APP_SPEC.md) |
| **Model-Driven App & BPF** | `IT Helpdesk Operations Hub` SiteMap, views, audit subgrids, and 4-stage Business Process Flow | [`power-apps/MODEL_DRIVEN_APP_SPEC.md`](./power-apps/MODEL_DRIVEN_APP_SPEC.md) |
| **Power Automate Cloud Flows** | Software Approval, Custom Connector Enrichment, 15-min SLA Escalation Monitor, and reusable `Scope_Try`/`Scope_Catch` Child Error Logger | [`power-automate/`](./power-automate/FLOW_SPECIFICATIONS.md) |
| **Custom Connector + REST API** | Working Node.js SLA & CMDB Asset Enrichment API (`npm test` verified) + Power Platform OpenAPI 2.0 `swagger.json` | [`connector/`](./connector/apiDefinition.swagger.json) |
| **SPFx React/TypeScript Web Part** | *Open Tickets by Priority* SharePoint/Teams web part with Dataverse `AadHttpClient`, MS Graph, and local Mock mode | [`spfx-open-tickets-webpart/`](./spfx-open-tickets-webpart/README.md) |
| **ALM, DLP Governance & CI/CD** | Solution manifest, Test/Prod deployment settings, DLP policy matrix, and GitHub Actions pipeline | [`alm/`](./alm/solution/Other/Solution.xml) & [`.github/workflows/`](./.github/workflows/power-platform-alm.yml) |
| **Free Tenant Setup & Resume Guide** | Step-by-step free Power Apps Developer Plan setup, 2-min demo script, and ATS resume bullets | [`docs/TENANT_SETUP_GUIDE.md`](./docs/TENANT_SETUP_GUIDE.md) & [`docs/RESUME_AND_DEMO_GUIDE.md`](./docs/RESUME_AND_DEMO_GUIDE.md) |

---

## Quick Start (Local Verification)

### 0. Launch the Interactive Local Workbench (No M365 Tenant Required)
Run the full local simulator mimicking **Canvas App + Dataverse RBAC & Business Rules + Power Automate Approvals/Escalations/Try-Catch Logging + SPFx Priority Web Part + Model-Driven BPF**:
```bash
cd simulator
npm test
npm start
```
Open `http://localhost:3090` in your browser.

### 1. Run & Test the Custom Connector REST API
```bash
cd connector/api
npm test
npm start
```
Endpoints exposed at `http://localhost:3080/api/v1`:
- `GET /api/v1/health`
- `POST /api/v1/tickets/enrich` (requires `x-api-key: anovia-dev-api-key`)
- `GET /api/v1/assets/{assetTag}` (requires `x-api-key: anovia-dev-api-key`)

### 2. Build the SPFx Web Part (Requires Node 18 LTS)
```bash
cd spfx-open-tickets-webpart
nvm use 18
npm install
gulp bundle --ship && gulp package-solution --ship
```

### 3. Deploy to Your Free Power Platform Developer Environment
Follow [`docs/TENANT_SETUP_GUIDE.md`](./docs/TENANT_SETUP_GUIDE.md) to provision a free Power Apps Developer environment and assemble/export the live `AnoviaITHelpdesk` managed solution.
