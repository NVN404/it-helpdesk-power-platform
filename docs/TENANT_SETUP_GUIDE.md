# Free Microsoft 365 & Power Platform Developer Setup Guide

Use this guide if you do not yet have a Microsoft 365 or Power Platform tenant. Everything below uses **official free developer programs**—no paid licenses required to build, test, and demo this project.

---

## Option A (Recommended): Free Azure Account + Entra ID User + Power Apps Developer Plan

Microsoft blocks personal `@gmail.com` / `@outlook.com` addresses from signing up directly for the **Power Apps Developer Plan**, and now restricts the **Microsoft 365 Developer Program E5 Sandbox** to Visual Studio / Partner accounts. The reliable free workaround is to create your own `.onmicrosoft.com` work account via a free Azure account:

1. **Sign up for an Azure Free Account** (`https://azure.microsoft.com/en-us/pricing/purchase-options/azure-account/`) using a personal Microsoft account (`@outlook.com` / `@hotmail.com`).
   - Microsoft asks for a debit/credit card for identity verification only—creating an Entra ID directory and users is **free** (do not deploy paid Azure VMs/services).
2. **Create a `.onmicrosoft.com` Work User in Microsoft Entra ID**:
   - Open `https://entra.microsoft.com` -> **Users** -> **All users** -> **New user** -> **Create new user**.
   - Username: `devadmin` (it becomes `devadmin@<yourtenant>.onmicrosoft.com`).
   - Under **Assignments -> Roles**, assign **Global Administrator** (or **Power Platform Administrator**), and save the temporary password.
3. **Activate the Free Power Apps Developer Plan**:
   - Open an **Incognito / InPrivate** browser window (critical so it doesn't use your personal account session).
   - Go to `https://www.microsoft.com/en-us/power-platform/products/power-apps/free` -> **Start free**.
   - Sign in with `devadmin@<yourtenant>.onmicrosoft.com` and update the password.
   - Open `https://make.powerapps.com` — your **Developer Environment** with **Dataverse, Canvas/Model-Driven Apps, Power Automate, and Custom Connectors** is now active for free.
4. **Need SharePoint Online / Teams / Outlook (for SPFx & Approval Cards)?**
   - Inside `https://admin.microsoft.com` (logged in as `devadmin@<yourtenant>.onmicrosoft.com`), go to **Billing -> Purchase services** and start a **free 30-day Microsoft 365 Business Basic or Business Standard trial** (remember to cancel auto-renew before day 30 so you aren't billed). This immediately provisions SharePoint Online, Teams, and Exchange/Outlook inside your same tenant!
   - Alternatively, you can build & demo the SPFx web part locally using its built-in `MockTicketService` without needing an M365 license.

---

## Step-by-Step Tenant Provisioning Checklist

### 1. Enable Your Power Platform Developer Environment
1. Open `https://admin.powerplatform.microsoft.com`.
2. Verify you have an environment of type **Developer** with **Dataverse = Enabled**.
3. If Dataverse is not enabled yet, click **+ New** -> Type: **Developer** -> Enable **Create a database for this environment** -> Currency: `INR` or `USD`, Language: `English`.

### 2. Install Local CLI Tools (macOS)
To work with SPFx and Power Platform ALM locally:

```bash
# 1. Install nvm and Node 18 LTS (required by SPFx build toolchain)
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.1/install.sh | bash
nvm install 18
nvm use 18

# 2. Install SPFx global tooling (when building .sppkg)
npm install -g yo gulp-cli @microsoft/generator-sharepoint

# 3. Install Power Platform CLI (PAC) via .NET SDK or VS Code extension
# Recommended on macOS: install the "Power Platform Tools" extension in VS Code,
# which bundles the `pac` CLI automatically, OR install .NET 8 SDK and run:
dotnet tool install --global Microsoft.PowerApps.CLI.Tool
```

### 3. Build Order (Follow This Exact Sequence)
1. **Run & test the local Custom Connector API** (`connector/api/`) so you understand the REST endpoints and payload contracts.
2. **Create the Dataverse Solution & Tables** using `dataverse/DATAVERSE_SCHEMA.md` and import `dataverse/seed-data/*.csv`.
3. **Configure Security Roles & Business Rules** from `dataverse/SECURITY_AND_RULES.md`.
4. **Import the Custom Connector** (`connector/apiDefinition.swagger.json`) in `make.powerapps.com -> Custom connectors`.
5. **Build the Component Library & Canvas + Model-Driven Apps** using the formulas and layouts in `power-apps/`.
6. **Build the 4 Power Automate Cloud Flows** (Approval, Triage/Enrichment, SLA Escalation, Central Error Logger Child Flow) using `power-automate/`.
7. **Build & deploy the SPFx Web Part** (`spfx-open-tickets-webpart/`) to your SharePoint App Catalog (or demo locally with mock mode).
8. **Export Unmanaged + Managed Solutions** into `alm/solution/` and push to GitHub so reviewers see real ALM artifacts.
