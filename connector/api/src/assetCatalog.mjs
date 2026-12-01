/**
 * In-memory IT asset & software entitlement lookup catalog.
 * Simulates an external CMDB / Asset Management REST API consumed by the Power Platform Custom Connector.
 */

const ASSETS = new Map([
  [
    "AST-1001",
    {
      assetTag: "AST-1001",
      model: "ThinkPad X1 Carbon Gen 12",
      os: "Windows 11 Enterprise",
      assignedDepartment: "Telecom Support",
      warrantyStatus: "Active",
      entitledSoftware: ["Microsoft 365 E5", "Teams Enterprise", "Cisco AnyConnect VPN"]
    }
  ],
  [
    "AST-1002",
    {
      assetTag: "AST-1002",
      model: "MacBook Pro 14 M3",
      os: "macOS Sequoia",
      assignedDepartment: "Power Platform Engineering",
      warrantyStatus: "Active",
      entitledSoftware: ["Microsoft 365 E5", "Visual Studio Code", "Power BI Desktop (VDI)"]
    }
  ],
  [
    "AST-1003",
    {
      assetTag: "AST-1003",
      model: "Dell Latitude 7440",
      os: "Windows 11 Enterprise",
      assignedDepartment: "Service Desk Operations",
      warrantyStatus: "Expiring Soon",
      entitledSoftware: ["Microsoft 365 E3", "ServiceNow Agent Workspace"]
    }
  ]
]);

/**
 * Retrieves an asset record by normalized asset tag.
 * @param {string} assetTag
 * @returns {object | null}
 */
export function getAssetByTag(assetTag) {
  if (!assetTag) return null;
  return ASSETS.get(String(assetTag).trim().toUpperCase()) ?? null;
}

/**
 * Lists all known assets in the CMDB catalog.
 * @returns {object[]}
 */
export function listAssets() {
  return Array.from(ASSETS.values());
}
