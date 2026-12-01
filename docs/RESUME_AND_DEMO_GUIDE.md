# Resume Bullets, Demo Script & Interview Prep (Tailored to Anovia)

Use this guide directly for your job application and resume screening!

---

## 1. ATS-Ready Resume Project Entry

Copy and adapt this under **Projects** on your resume (matches Anovia's exact keywords: *Canvas & Model-Driven Power Apps, Component Libraries, Power Automate approvals/child flows/retries/logging, Dataverse security roles & business rules, Custom Connector REST API, SPFx React/TypeScript, ALM*):

> **Enterprise IT Helpdesk & SLA Escalation Platform** | *Power Apps, Dataverse, Power Automate, SPFx (React/TS), Custom Connector, GitHub Actions*
> - Designed and built an end-to-end **IT Helpdesk ticketing solution** featuring a responsive **Canvas App** (with a reusable **Power Apps Component Library**) for employee intake/agent triage and a **Model-Driven App** with a 4-stage **Business Process Flow** for IT operations managers.
> - Modeled relational **Dataverse** tables (`Tickets`, `Categories`, `Support Agents`, `Flow Execution Logs`), enforced least-privilege **Security Roles** (Employee, Agent, Manager), and implemented entity-scoped **Business Rules** requiring assignee validation on High/Critical tickets.
> - Engineered **Power Automate** cloud flows for multi-stage **software access approvals**, Teams/Outlook notifications, and scheduled **SLA breach escalations** using **Child Flows**, **Scope Try/Catch error handling**, exponential **retry policies**, and centralized Dataverse error logging.
> - Developed a RESTful **SLA & CMDB Asset Enrichment API** (Node.js) exposed via an **OpenAPI 2.0 Custom Connector**, and built an **SPFx React/TypeScript web part** displaying open tickets by priority on SharePoint Online using Microsoft Graph / Dataverse Web API.
> - Configured solution-aware **ALM** with Environment Variables, Connection References, **DLP governance policies**, and a **GitHub Actions CI/CD** pipeline (`Dev Unmanaged -> Test/Prod Managed`).

---

## 2. Two-Minute Demo Video Script (Loom / Screen Recording)

Record a crisp **90–120 second** video and link it at the top of your GitHub `README.md`:

1. **0:00–0:20 (Hook)**: *"Hi, I built an Enterprise IT Helpdesk & SLA Escalation platform on Microsoft Power Platform and SPFx—the exact type of service-desk workflow Anovia supports."*
2. **0:20–0:45 (Canvas App + Dataverse Business Rule)**: Submit a *Software Access (High)* ticket in the Canvas App, show the auto-generated `INC-00xxx` number, then show the Dataverse Business Rule blocking an agent from moving a High-priority ticket out of `New` without an assignee.
3. **0:45–1:15 (Power Automate + Custom Connector)**: Show Flow 2 calling the `EnrichTicket` Custom Connector to set SLA due time + Flow 1 sending an Approval card in Teams/Outlook + `Scope_Try / Scope_Catch` logging into `Flow Execution Logs`.
4. **1:15–1:45 (Model-Driven App + SPFx Web Part)**: Show the Model-Driven App Business Process Flow and the SharePoint **Open Tickets by Priority** SPFx React/TypeScript web part filtering Critical/High tickets.
5. **1:45–2:00 (ALM)**: Briefly show the `AnoviaITHelpdesk` Solution with Environment Variables and GitHub Actions workflow.

---

## 3. Top 5 Interview Questions You Will Nail

1. **Why did you use both a Canvas App and a Model-Driven App?**
   *Answer*: Canvas gives employees and L1 agents a tailored, mobile-friendly UX with custom components; Model-Driven gives Managers structured views, dashboards, and a Business Process Flow over the exact same Dataverse tables with zero duplicate data.
2. **Why put the "High priority needs assignee" rule in a Dataverse Business Rule instead of only Power Fx?**
   *Answer*: Setting the Business Rule scope to **Entity** protects data integrity across *every* entry point—Canvas App, Model-Driven App, Power Automate, or API imports.
3. **How do you handle failures in Power Automate?**
   *Answer*: I configure exponential retries on transient connector calls, wrap core steps in `Scope_Try`, attach a `Scope_Catch` (`runAfter: Failed, TimedOut, Skipped`), extract the failed action via `result('Scope_Try')`, and invoke a reusable Child Flow that logs the run ID and error to `cr_flowexecutionlog`.
4. **How do you move solutions from Dev to Prod safely?**
   *Answer*: Dev uses an Unmanaged solution; CI/CD packs and exports a **Managed** solution to Test/Prod using deployment settings JSON for Environment Variables and Connection References, plus Solution Checker validation.
5. **How does your SPFx web part connect to Dataverse / M365?**
   *Answer*: It uses SPFx's `AadHttpClientFactory` for Entra ID-authenticated Dataverse Web API calls and `MSGraphClientFactory` for user context, with a clean service interface (`ITicketService`) and `MockTicketService` for local workbench testing.
