# SPFx Web Part — Open Tickets by Priority

A SharePoint Framework (SPFx v1.19) React + TypeScript web part that displays live open IT Helpdesk tickets grouped by **Critical, High, Medium, and Low** priority, with SLA countdowns and unassigned-ticket risk indicators.

## Features
- **Supports SharePoint Pages & Microsoft Teams Tabs** (`supportedHosts` includes `SharePointWebPart`, `TeamsPersonalApp`, `TeamsTab`).
- **Dataverse Web API + Microsoft Graph**: Queries `cr_helpdesktickets` via `AadHttpClient` and resolves the signed-in user via `MSGraphClientFactory`.
- **Workbench Mock Mode**: Includes `MockTicketService` so you can preview and demo the UI without waiting for live tenant permissions.
- **Property Pane Configuration**: Toggle mock/live mode, configure Dataverse Environment URL, and adjust max items.

## Build & Package (`.sppkg`)
SPFx v1.19 requires **Node.js 18 LTS**:

```bash
nvm use 18
npm install
gulp serve --nobrowser          # Local / hosted workbench preview
gulp bundle --ship
gulp package-solution --ship    # Generates sharepoint/solution/anovia-helpdesk-spfx.sppkg
```

## SharePoint App Catalog Deployment
1. Upload `sharepoint/solution/anovia-helpdesk-spfx.sppkg` to the **SharePoint Tenant App Catalog** (`Apps for SharePoint`).
2. Check **Make this solution available to all sites in the organization** (or deploy per-site).
3. Approve the **API access requests** (`Microsoft Graph -> User.Read`, and Dataverse resource permission if connecting live) in **SharePoint Admin Center -> Advanced -> API access**.
4. Add **Open Tickets by Priority** to any modern SharePoint page and enter your Dataverse Environment URL in the web part Property Pane.
