import type { InputSchemaMetaType, OutputSchemaMetaType, SecretSchemaMetaType } from "@fastgpt-plugin/sdk-factory";
import z from "zod";

const text = (title: string, description: string, max = 1024) =>
  z.string().min(1).max(max).meta({ title, description, toolDescription: description } satisfies InputSchemaMetaType);

const incidentId = text("Incident ID", "PagerDuty incident identifier.", 128);
const serviceId = text("Service ID", "PagerDuty service identifier that owns the incident.", 128);
const fromEmail = z.string().email().max(320).meta({
  title: "From Email",
  description: "Email address of the PagerDuty user on whose behalf the action is performed.",
  toolDescription: "PagerDuty user email for action attribution.",
} satisfies InputSchemaMetaType);

const status = z.enum(["triggered", "acknowledged", "resolved"]).meta({
  title: "Incident Status",
  description: "PagerDuty incident lifecycle status.",
  toolDescription: "Incident lifecycle status.",
} satisfies InputSchemaMetaType);

const limit = z.number().int().min(1).max(100).default(25).meta({
  title: "Limit",
  description: "Maximum number of incidents to return (1-100).",
  toolDescription: "Maximum incidents to return.",
} satisfies InputSchemaMetaType);

export const secretSchema = z.object({
  apiToken: z.string().min(1).max(512).meta({
    title: "PagerDuty API Token",
    description: "PagerDuty REST API token with the least privilege required by this plugin.",
    isSecret: true,
  } satisfies SecretSchemaMetaType),
});

export const listIncidentsInputSchema = z.object({
  statuses: z.array(status).min(1).max(3).default(["triggered", "acknowledged"]),
  serviceId: serviceId.optional(),
  urgency: z.enum(["high", "low"]).optional().meta({
    title: "Urgency",
    description: "Optional PagerDuty incident urgency filter.",
    toolDescription: "Filter incidents by urgency.",
  } satisfies InputSchemaMetaType),
  sortBy: z.enum(["created_at:asc", "created_at:desc", "urgency:asc", "urgency:desc"]).default("created_at:desc").meta({
    title: "Sort By",
    description: "PagerDuty incident sort order.",
    toolDescription: "Incident sort order.",
  } satisfies InputSchemaMetaType),
  limit,
  offset: z.number().int().min(0).max(10000).default(0).meta({
    title: "Offset",
    description: "Number of incidents to skip for pagination.",
    toolDescription: "Pagination offset.",
  } satisfies InputSchemaMetaType),
});

export const getIncidentInputSchema = z.object({ incidentId });

export const createIncidentInputSchema = z.object({
  title: text("Title", "Short incident title.", 1024),
  serviceId,
  urgency: z.enum(["high", "low"]).default("high").meta({
    title: "Urgency",
    description: "PagerDuty incident urgency.",
    toolDescription: "Incident urgency.",
  } satisfies InputSchemaMetaType),
  fromEmail,
  body: text("Body", "Optional incident details or context.", 10000).optional(),
});

export const acknowledgeIncidentInputSchema = z.object({ incidentId, fromEmail });

export const resolveIncidentInputSchema = z.object({
  incidentId,
  fromEmail,
  resolution: text("Resolution", "Optional explanation of how the incident was resolved.", 10000).optional(),
});

const success = z.literal(true).meta({ title: "Success" } satisfies OutputSchemaMetaType);
const object = z.record(z.string(), z.unknown());

export const listIncidentsOutputSchema = z.object({
  success,
  incidents: z.array(object),
  limit: z.number().int(),
  offset: z.number().int(),
  total: z.number().int().optional(),
  more: z.boolean(),
  nextOffset: z.number().int().optional(),
});

export const incidentOutputSchema = z.object({ success, incident: object });

export type PagerDutySecrets = z.output<typeof secretSchema>;
export type ListIncidentsInput = z.output<typeof listIncidentsInputSchema>;
export type GetIncidentInput = z.output<typeof getIncidentInputSchema>;
export type CreateIncidentInput = z.output<typeof createIncidentInputSchema>;
export type AcknowledgeIncidentInput = z.output<typeof acknowledgeIncidentInputSchema>;
export type ResolveIncidentInput = z.output<typeof resolveIncidentInputSchema>;
export type ListIncidentsOutput = z.output<typeof listIncidentsOutputSchema>;
export type IncidentOutput = z.output<typeof incidentOutputSchema>;
