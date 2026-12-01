import * as React from "react";
import * as ReactDom from "react-dom";
import { Version } from "@microsoft/sp-core-library";
import {
  IPropertyPaneConfiguration,
  PropertyPaneSlider,
  PropertyPaneTextField,
  PropertyPaneToggle
} from "@microsoft/sp-property-pane";
import { BaseClientSideWebPart } from "@microsoft/sp-webpart-base";
import {
  OpenTicketsDashboard,
  IOpenTicketsDashboardProps
} from "./components/OpenTicketsDashboard";
import { ITicketService } from "./services/ITicketService";
import { MockTicketService } from "./services/MockTicketService";
import { DataverseTicketService } from "./services/DataverseTicketService";

export interface IOpenTicketsByPriorityWebPartProps {
  title: string;
  dataverseOrgUrl: string;
  useMockData: boolean;
  maxItems: number;
}

export default class OpenTicketsByPriorityWebPart extends BaseClientSideWebPart<IOpenTicketsByPriorityWebPartProps> {
  public render(): void {
    const useMock =
      this.properties.useMockData || !this.properties.dataverseOrgUrl?.trim();

    const ticketService: ITicketService = useMock
      ? new MockTicketService()
      : new DataverseTicketService(
          this.context,
          this.properties.dataverseOrgUrl
        );

    const element: React.ReactElement<IOpenTicketsDashboardProps> =
      React.createElement(OpenTicketsDashboard, {
        title: this.properties.title || "Open IT Helpdesk Tickets by Priority",
        maxItems: this.properties.maxItems || 20,
        isMockMode: useMock,
        ticketService
      });

    ReactDom.render(element, this.domElement);
  }

  protected onDispose(): void {
    ReactDom.unmountComponentAtNode(this.domElement);
  }

  protected get dataVersion(): Version {
    return Version.parse("1.0");
  }

  protected getPropertyPaneConfiguration(): IPropertyPaneConfiguration {
    return {
      pages: [
        {
          header: {
            description:
              "Configure Dataverse connection and display options for the Open Tickets dashboard."
          },
          groups: [
            {
              groupName: "Data Source & Display",
              groupFields: [
                PropertyPaneTextField("title", {
                  label: "Web Part Title"
                }),
                PropertyPaneToggle("useMockData", {
                  label: "Use Local Mock Data (Workbench Mode)",
                  onText: "Mock Data",
                  offText: "Live Dataverse"
                }),
                PropertyPaneTextField("dataverseOrgUrl", {
                  label: "Dataverse Environment URL",
                  description: "Example: https://org12345.crm8.dynamics.com",
                  disabled: this.properties.useMockData
                }),
                PropertyPaneSlider("maxItems", {
                  label: "Maximum Open Tickets",
                  min: 5,
                  max: 50,
                  step: 5
                })
              ]
            }
          ]
        }
      ]
    };
  }
}
