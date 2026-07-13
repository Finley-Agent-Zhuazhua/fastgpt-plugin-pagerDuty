import { createToolHandler, defineToolSet } from "@fastgpt-plugin/sdk-factory";
import {
  acknowledgeIncident,
  createIncident,
  getIncident,
  listIncidents,
  resolveIncident,
} from "./src/operations";
import {
  acknowledgeIncidentInputSchema,
  createIncidentInputSchema,
  getIncidentInputSchema,
  incidentOutputSchema,
  listIncidentsInputSchema,
  listIncidentsOutputSchema,
  resolveIncidentInputSchema,
  secretSchema,
  type PagerDutySecrets,
} from "./src/schemas";

function requireSecrets(secrets: PagerDutySecrets | undefined): PagerDutySecrets {
  if (!secrets?.apiToken?.trim()) throw new Error("PagerDuty apiToken secret is required");
  return secrets;
}

const listIncidentsHandler = createToolHandler({
  inputSchema: listIncidentsInputSchema,
  outputSchema: listIncidentsOutputSchema,
  secretSchema,
  handler: async (input, ctx) => listIncidents({ ...input, ...requireSecrets(ctx.secrets) }),
});

const getIncidentHandler = createToolHandler({
  inputSchema: getIncidentInputSchema,
  outputSchema: incidentOutputSchema,
  secretSchema,
  handler: async (input, ctx) => getIncident({ ...input, ...requireSecrets(ctx.secrets) }),
});

const createIncidentHandler = createToolHandler({
  inputSchema: createIncidentInputSchema,
  outputSchema: incidentOutputSchema,
  secretSchema,
  handler: async (input, ctx) => createIncident({ ...input, ...requireSecrets(ctx.secrets) }),
});

const acknowledgeIncidentHandler = createToolHandler({
  inputSchema: acknowledgeIncidentInputSchema,
  outputSchema: incidentOutputSchema,
  secretSchema,
  handler: async (input, ctx) => acknowledgeIncident({ ...input, ...requireSecrets(ctx.secrets) }),
});

const resolveIncidentHandler = createToolHandler({
  inputSchema: resolveIncidentInputSchema,
  outputSchema: incidentOutputSchema,
  secretSchema,
  handler: async (input, ctx) => resolveIncident({ ...input, ...requireSecrets(ctx.secrets) }),
});

export default defineToolSet({
  manifest: {
    pluginId: "pagerDuty",
    name: { en: "PagerDuty", "zh-CN": "PagerDuty" },
    description: {
      en: "Create, inspect, acknowledge, and resolve PagerDuty incidents.",
      "zh-CN": "创建、查询、确认和解决 PagerDuty Incident。",
    },
    version: "0.1.0",
    versionDescription: {
      en: "Initial PagerDuty incident lifecycle tools.",
      "zh-CN": "初始 PagerDuty Incident 生命周期工具。",
    },
    toolDescription: "Manage PagerDuty incidents with a configured API token and explicit user attribution for mutating actions.",
    tutorialUrl: "https://developer.pagerduty.com/api-reference/",
    tags: ["tools", "productivity"],
    permission: [],
  },
  secretSchema,
  children: [
    {
      id: "listIncidents",
      name: { en: "List Incidents", "zh-CN": "查询 Incident" },
      description: { en: "List PagerDuty incidents.", "zh-CN": "查询 PagerDuty Incident。" },
      toolDescription: "Filter PagerDuty incidents by status, service, urgency, and sort order.",
      handler: listIncidentsHandler,
    },
    {
      id: "getIncident",
      name: { en: "Get Incident", "zh-CN": "读取 Incident" },
      description: { en: "Read one PagerDuty incident.", "zh-CN": "读取一个 PagerDuty Incident。" },
      toolDescription: "Retrieve a PagerDuty incident by ID.",
      handler: getIncidentHandler,
    },
    {
      id: "createIncident",
      name: { en: "Create Incident", "zh-CN": "创建 Incident" },
      description: { en: "Create a PagerDuty incident.", "zh-CN": "创建 PagerDuty Incident。" },
      toolDescription: "Create a triggered PagerDuty incident for a service.",
      handler: createIncidentHandler,
    },
    {
      id: "acknowledgeIncident",
      name: { en: "Acknowledge Incident", "zh-CN": "确认 Incident" },
      description: { en: "Acknowledge a PagerDuty incident.", "zh-CN": "确认 PagerDuty Incident。" },
      toolDescription: "Move a PagerDuty incident to acknowledged status.",
      handler: acknowledgeIncidentHandler,
    },
    {
      id: "resolveIncident",
      name: { en: "Resolve Incident", "zh-CN": "解决 Incident" },
      description: { en: "Resolve a PagerDuty incident.", "zh-CN": "解决 PagerDuty Incident。" },
      toolDescription: "Resolve a PagerDuty incident and optionally record a resolution note.",
      handler: resolveIncidentHandler,
    },
  ],
});
