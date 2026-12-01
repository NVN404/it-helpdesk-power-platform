# Power Platform Governance, DLP Policies & ALM Strategy

## 1. Environment Strategy (Dev -> Test -> Prod)

| Environment | Type | Solution Mode | Purpose |
| :--- | :--- | :--- | :--- |
| **Helpdesk - Dev** | Developer / Sandbox | **Unmanaged** | Active development, Power Fx edits, Dataverse schema updates |
| **Helpdesk - Test** | Sandbox | **Managed** | UAT, RBAC security role verification, SLA escalation testing |
| **Helpdesk - Prod** | Production | **Managed** | Live end-user and agent operations (no direct customizations) |

All external endpoints and recipients (`anv_ApiBaseUrl`, `anv_ApprovalManagerEmail`, `anv_EscalationManagerEmail`, `anv_HelpdeskTeamsChannelId`) are stored as **Environment Variables** and overridden cleanly via `alm/deployment-settings/*.settings.json`.

---

## 2. Data Loss Prevention (DLP) Policy Design

Under a tenant or environment-scoped DLP policy (`Anovia-IT-Helpdesk-DLP`), connectors are strictly segmented so corporate Dataverse/M365 data cannot exfiltrate to consumer services:

| Classification | Connectors Allowed Together |
| :--- | :--- |
| **Business** | Microsoft Dataverse, Office 365 Outlook, Microsoft Teams, Approvals, SharePoint, Microsoft Entra ID, **Custom Connector (`https://helpdesk-enrichment-api.azurewebsites.net/*`)** |
| **Non-Business** | Standard non-sensitive productivity connectors (isolated from Business flows) |
| **Blocked** | Social media, personal cloud storage (Dropbox, Google Drive), unapproved generic HTTP webhooks |

### Custom Connector Endpoint Pattern Governance
- Only the approved Azure App Service HTTPS endpoint (`https://helpdesk-enrichment-api.azurewebsites.net/*`) is permitted in the **Business** DLP bucket using **Connector Action Control** (`EnrichTicket`, `GetAssetByTag`) and `x-api-key` authentication.
- Generic unauthenticated `HTTP` actions are restricted or monitored via **Center of Excellence (CoE) Starter Kit** compliance flows.
