# Canvas App & Component Library Specification

**App Name**: `IT Helpdesk Portal` (Responsive Tablet/Desktop Canvas App with Dataverse)

---

## 1. Power Apps Component Library (`AnoviaHelpdeskComponents`)

Build these three reusable components in a separate **Component Library** inside the `AnoviaITHelpdesk` solution, then import them into the Canvas App:

### Component 1: `cmpHeaderBar`
- **Custom Input Properties**:
  - `Title` (Text)
  - `Subtitle` (Text)
  - `CurrentUserRole` (Text — `"Employee"` | `"Agent"` | `"Manager"`)
  - `ShowBackButton` (Boolean)
- **Custom Output / Event Property**:
  - `OnNavigateQueue` (Behavior — fires when Agent clicks "Agent Queue")
- **Controls**: Branded top bar (`#0F6CBD`), role badge pill (`Self.CurrentUserRole`), user avatar (`User().Image`), navigation toggle button (`Visible = Self.CurrentUserRole <> "Employee"`).

### Component 2: `cmpPriorityPill`
- **Custom Input Properties**:
  - `PriorityText` (Text — `"Critical"` | `"High"` | `"Medium"` | `"Low"`)
- **Fill Color Formula**:
```powerfx
Switch(
    Self.PriorityText,
    "Critical", ColorValue("#FDE7E9"),
    "High",     ColorValue("#FFF4CE"),
    "Medium",   ColorValue("#DEECF9"),
    ColorValue("#DFF6DD")
)
```
- **Font Color Formula**:
```powerfx
Switch(
    Self.PriorityText,
    "Critical", ColorValue("#A4262C"),
    "High",     ColorValue("#8A3707"),
    "Medium",   ColorValue("#004578"),
    ColorValue("#107C10")
)
```

### Component 3: `cmpConfirmDialog`
- **Custom Input Properties**: `IsVisible` (Boolean), `Heading` (Text), `Message` (Text)
- **Custom Behavior Properties**: `OnConfirm` (Behavior), `OnCancel` (Behavior)
- Used before resolving or escalating a Critical ticket.

---

## 2. Canvas App Formulas (`App.OnStart` & `App.Formulas`)

### `App.OnStart`
```powerfx
// Resolve current user's Dataverse SystemUser record and Agent profile
Set(varCurrentUser, LookUp(Users, 'Primary Email' = User().Email));
Set(varAgentProfile, LookUp('Support Agents', Email = User().Email && 'Is Available' = true));
Set(
    varUserRole,
    If(
        !IsBlank(varAgentProfile) && varAgentProfile.'Support Tier' = 'Support Tier (Support Agents)'.L3,
        "Manager",
        !IsBlank(varAgentProfile),
        "Agent",
        "Employee"
    )
);

// Cache active categories for fast dropdown rendering
ClearCollect(
    colActiveCategories,
    Filter('Ticket Categories', 'Is Active' = true)
);
```

---

## 3. Screen 1: `HomeScreen` (Employee Self-Service & My Tickets)

### Submit Ticket Button (`btnSubmitTicket.OnSelect`)
Includes client-side validation, automatic SLA fallback, and `IfError` handling so Dataverse Business Rule errors surface gracefully:

```powerfx
If(
    IsBlank(Trim(txtTitle.Text)) || IsBlank(Trim(txtDescription.Text)) || IsBlank(ddCategory.Selected),
    Notify("Please complete Title, Category, and Description before submitting.", NotificationType.Error),
    With(
        {
            varSelectedCat: ddCategory.Selected,
            varSelectedPriority: ddPriority.Selected.Value
        },
        IfError(
            Set(
                varCreatedTicket,
                Patch(
                    'Helpdesk Tickets',
                    Defaults('Helpdesk Tickets'),
                    {
                        Title: Trim(txtTitle.Text),
                        Description: Trim(txtDescription.Text),
                        Category: varSelectedCat,
                        Priority: varSelectedPriority,
                        Status: If(
                            varSelectedCat.'Requires Approval',
                            'Status (Helpdesk Tickets)'.'Pending Approval',
                            'Status (Helpdesk Tickets)'.New
                        ),
                        'Approval Status': If(
                            varSelectedCat.'Requires Approval',
                            'Approval Status (Helpdesk Tickets)'.Pending,
                            'Approval Status (Helpdesk Tickets)'.'Not Required'
                        ),
                        Requester: varCurrentUser,
                        'Asset Tag': Upper(Trim(txtAssetTag.Text)),
                        'SLA Due At': DateAdd(
                            Now(),
                            varSelectedCat.'Default SLA (Hours)',
                            TimeUnit.Hours
                        )
                    }
                )
            );
            Reset(txtTitle);
            Reset(txtDescription);
            Reset(txtAssetTag);
            Notify(
                $"Ticket {varCreatedTicket.'Ticket Number'} created successfully.",
                NotificationType.Success
            ),
            Notify(
                $"Unable to submit ticket: {FirstError.Message}",
                NotificationType.Error
            )
        )
    )
)
```

### My Tickets Gallery (`galMyTickets.Items`)
```powerfx
SortByColumns(
    Filter(
        'Helpdesk Tickets',
        Requester.'Primary Email' = User().Email,
        IsBlank(txtMySearch.Text) || txtMySearch.Text in Title || txtMySearch.Text in 'Ticket Number'
    ),
    "createdon",
    SortOrder.Descending
)
```

---

## 4. Screen 2: `AgentQueueScreen` (Agent Triage & Status Updates)

Visible only to Agents and Managers (`varUserRole <> "Employee"`).

### Queue Gallery (`galAgentQueue.Items`)
```powerfx
SortByColumns(
    Filter(
        'Helpdesk Tickets',
        (ddFilterPriority.Selected.Value = "All" || Text(Priority) = ddFilterPriority.Selected.Value),
        (ddFilterStatus.Selected.Value = "All" || Text(Status) = ddFilterStatus.Selected.Value),
        (chkOnlyOpen.Value = false || (Status <> 'Status (Helpdesk Tickets)'.Resolved && Status <> 'Status (Helpdesk Tickets)'.Closed)),
        IsBlank(txtQueueSearch.Text) || txtQueueSearch.Text in Title || txtQueueSearch.Text in 'Ticket Number'
    ),
    "cr_sladueat",
    SortOrder.Ascending
)
```

### Update Assignment & Status (`btnUpdateTicket.OnSelect`)
Enforces the same rule as Dataverse Business Rule 1 in the UI before calling `Patch`, and catches server-side validation via `IfError`:

```powerfx
If(
    (ddEditPriority.Selected.Value = 'Priority (Helpdesk Tickets)'.High || ddEditPriority.Selected.Value = 'Priority (Helpdesk Tickets)'.Critical)
    && ddEditStatus.Selected.Value <> 'Status (Helpdesk Tickets)'.New
    && IsBlank(ddEditAssignee.Selected),
    Notify("High and Critical tickets must have an Assigned Agent.", NotificationType.Warning),
    IfError(
        Patch(
            'Helpdesk Tickets',
            galAgentQueue.Selected,
            {
                Priority: ddEditPriority.Selected.Value,
                Status: ddEditStatus.Selected.Value,
                'Assigned Agent': ddEditAssignee.Selected,
                'Resolution Notes': Trim(txtResolutionNotes.Text)
            }
        );
        Notify("Ticket updated.", NotificationType.Success),
        Notify($"Update rejected by Dataverse: {FirstError.Message}", NotificationType.Error)
    )
)
```

---

## 5. Screen 3: `TicketDetailScreen` (SLA Countdown & CMDB Asset Info)

### SLA Countdown Label (`lblSlaCountdown.Text`)
```powerfx
With(
    { minsLeft: DateDiff(Now(), varSelectedTicket.'SLA Due At', TimeUnit.Minutes) },
    If(
        minsLeft < 0,
        $"BREACHED ({Abs(minsLeft)} mins overdue)",
        If(
            minsLeft >= 60,
            $"{RoundDown(minsLeft / 60, 0)}h {Mod(minsLeft, 60)}m remaining",
            $"{minsLeft}m remaining"
        )
    )
)
```
