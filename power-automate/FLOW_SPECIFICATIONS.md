# Power Automate Cloud Flows Specification

All 4 flows reside inside the `AnoviaITHelpdesk` solution, use **Connection References** (`cr_conref_dataverse`, `cr_conref_teams`, `cr_conref_outlook`, `cr_conref_approvals`, `cr_conref_helpdesk_api`), and implement **Try / Catch Scopes + Retry Policies + Centralized Error Logging**.

---

## Flow 1: `HELPDESK - Software & Special Request Approval`
- **Trigger**: Dataverse — *When a row is added, modified or deleted*
  - Change Type: `Added`
  - Table: `Helpdesk Tickets (cr_helpdesktickets)`
  - Scope: `Organization`
  - **Trigger Condition** (prevents unnecessary flow runs!):
    `@equals(triggerOutputs()?['body/cr_approvalstatus'], 2)` *(2 = Pending)*
- **Retry Policy** (on Approval & Dataverse Update actions):
  - Type: `Exponential Interval` | Count: `3` | Interval: `PT10S` | Minimum: `PT5S` | Maximum: `PT1M`
- **Try Scope (`Scope_Try`)**:
  1. `Get a row by ID` -> `cr_ticketcategories` (`_cr_categoryid_value`) and `systemusers` (`_cr_requesterid_value`)
  2. `Approvals — Start and wait for an approval`:
     - Approval Type: `Approve/Reject - First to respond`
     - Title: `concat('Approval Required: ', triggerOutputs()?['body/cr_ticketnumber'], ' - ', triggerOutputs()?['body/cr_title'])`
     - Assigned To: Environment Variable `anv_ApprovalManagerEmail`
     - Details (Markdown): Ticket number, requester display name, category, priority, justification (`cr_description`), asset tag.
  3. `Condition` — `outputs('Start_and_wait_for_an_approval')?['body/outcome']` equals `'Approve'`:
     - **If Yes**:
       - `Dataverse Update Row`: `Approval Status = Approved (3)`, `Status = Assigned (3)` (or `New` if unassigned).
       - `Outlook (V2) Send Email` + `Teams Post Adaptive Card` to Requester confirming approval.
     - **If No**:
       - `Dataverse Update Row`: `Approval Status = Rejected (4)`, `Status = Closed (6)`, `Resolution Notes = concat('Rejected by ', outputs('Start_and_wait_for_an_approval')?['body/responder/displayName'], ': ', outputs('Start_and_wait_for_an_approval')?['body/comments'])`.
       - `Outlook (V2) Send Email` notifying Requester with rejection comments.
- **Catch Scope (`Scope_Catch`)**:
  - Configure `runAfter`: `Scope_Try -> has failed, is skipped, has timed out`
  - Calls **Child Flow: `HELPDESK - Central Error Logger`** passing:
    - `flowName`: `workflow()['tags']['flowDisplayName']`
    - `flowRunId`: `workflow()['run']['name']`
    - `ticketId`: `triggerOutputs()?['body/cr_helpdeskticketid']`
    - `scopeResultJson`: `string(result('Scope_Try'))`
  - Action `Terminate` (`Status: Failed`) so Power Automate run history also accurately reflects the failure.

---

## Flow 2: `HELPDESK - Ticket Triage & Custom Connector Enrichment`
- **Trigger**: Dataverse — *When a row is added* on `cr_helpdesktickets`
- **Try Scope (`Scope_Try`)**:
  1. `Get a row by ID` -> `cr_ticketcategories` (`_cr_categoryid_value`)
  2. **Custom Connector Action**: `IT Helpdesk Enrichment & CMDB API -> EnrichTicket`
     - `ticketNumber`: `triggerOutputs()?['body/cr_ticketnumber']`
     - `title`: `triggerOutputs()?['body/cr_title']`
     - `category`: `outputs('Get_Category')?['body/cr_name']`
     - `priority`: `triggerOutputs()?['body/cr_priority@OData.Community.Display.V1.FormattedValue']`
     - `assetTag`: `triggerOutputs()?['body/cr_assettag']`
     - `createdAt`: `triggerOutputs()?['body/createdon']`
     - **Retry Policy**: Exponential, Count `3`, Interval `PT10S`
  3. `Dataverse Update Row`:
     - Set `cr_sladueat` = `outputs('EnrichTicket')?['body/slaDueAt']`
     - Append CMDB device details (model, OS, warranty) to internal triage note if `assetFound == true`
  4. `Teams — Post message in a chat or channel`:
     - Channel: Environment Variable `anv_HelpdeskTeamsChannelId`
     - Posts formatted card with Priority badge, Support Group (`outputs('EnrichTicket')?['body/supportGroup']`), Recommended Tier, and SLA Due timestamp.
- **Catch Scope (`Scope_Catch`)**:
  - Logs failure to `HELPDESK - Central Error Logger` child flow, then falls back gracefully to default category SLA hours so the ticket is never left without an SLA.

---

## Flow 3: `HELPDESK - SLA Escalation Monitor`
- **Trigger**: `Recurrence` — Every `15 minutes`
- **Try Scope (`Scope_Try`)**:
  1. `Dataverse List Rows` on `cr_helpdesktickets`:
     - **OData Filter Query**:
       ```odata
       (cr_priority eq 3 or cr_priority eq 4) and cr_status eq 1 and cr_escalationlevel eq 0 and createdon lt @{addMinutes(utcNow(), -30)}
       ```
       *(Finds High/Critical tickets still in `New` status after 30 minutes without being picked up!)*
  2. `Apply to each` (`value` from List Rows):
     - `Teams — Post message` & `Outlook — Send an email (V2)` to Helpdesk Manager (`anv_EscalationManagerEmail`) with `[ESCALATION]` subject and direct Model-Driven App record link.
     - `Dataverse Update Row`: Set `cr_escalationlevel = 1`.
     - Calls **Child Flow: `HELPDESK - Central Error Logger`** with `Severity = Warning` (`2`) to record an audit trail of the escalation.
- **Catch Scope (`Scope_Catch`)**:
  - Logs any failure via `HELPDESK - Central Error Logger`.

---

## Flow 4 (Child Flow): `HELPDESK - Central Error Logger`
- **Trigger**: `Manually trigger a flow` (`manual` request trigger)
  - Inputs: `flowName` (Text), `flowRunId` (Text), `ticketId` (Text, optional), `severity` (Integer: `1=Info, 2=Warning, 3=Error`), `scopeResultJson` (Text)
- **Actions**:
  1. `Parse JSON` / `Filter array` on `json(triggerBody()['scopeResultJson'])` where `item()?['status']` is `'Failed'` or `'TimedOut'`
  2. Extract first failed action name (`first(body('Filter_Failed_Actions'))?['name']`) and error message (`coalesce(first(body('Filter_Failed_Actions'))?['error']?['message'], first(body('Filter_Failed_Actions'))?['outputs']?['body']?['error']?['message'], 'Unknown error')`)
  3. `Dataverse Add a new row` in `cr_flowexecutionlogs`:
     - `cr_flowname`, `cr_flowrunid`, `cr_ticketid` (if not empty), `cr_severity`, `cr_failedaction`, `cr_errormessage`, `cr_loggedat = utcNow()`
  4. `Condition`: If `severity == 3` (`Error`), send high-importance Teams/Outlook alert to Power Platform Support Admin.
  5. `Respond to a PowerApp or flow`: Return `{ "logged": true }`.
