import { PagerDutyClient } from "./client";
import type {
  AcknowledgeIncidentInput,
  CreateIncidentInput,
  GetIncidentInput,
  IncidentOutput,
  ListIncidentsInput,
  ListIncidentsOutput,
  PagerDutySecrets,
  ResolveIncidentInput,
} from "./schemas";

type WithSecrets<T> = T & PagerDutySecrets;
type ListResponse = { payload: unknown };

type JsonObject = Record<string, unknown>;

export async function listIncidents(input: WithSecrets<ListIncidentsInput>): Promise<ListIncidentsOutput> {
  const response = await new PagerDutyClient(input).listIncidents(input);
  const payload = asObject(response.payload, "incidents response");
  const incidents = asArray(payload.incidents, "incidents").map((value) => asObject(value, "incident"));
  const limit = asNumber(payload.limit, input.limit);
  const offset = asNumber(payload.offset, input.offset);
  const more = payload.more === true;
  return {
    success: true,
    incidents,
    limit,
    offset,
    ...(typeof payload.total === "number" ? { total: payload.total } : {}),
    more,
    ...(more ? { nextOffset: offset + limit } : {}),
  };
}

export async function getIncident(input: WithSecrets<GetIncidentInput>): Promise<IncidentOutput> {
  const response = await new PagerDutyClient(input).getIncident(input.incidentId);
  return { success: true, incident: asObject(asObject(response.payload, "incident response").incident, "incident") };
}

export async function createIncident(input: WithSecrets<CreateIncidentInput>): Promise<IncidentOutput> {
  const response = await new PagerDutyClient(input).createIncident(input);
  return { success: true, incident: asObject(asObject(response.payload, "incident response").incident, "incident") };
}

export async function acknowledgeIncident(input: WithSecrets<AcknowledgeIncidentInput>): Promise<IncidentOutput> {
  const response = await new PagerDutyClient(input).acknowledgeIncident(input);
  return { success: true, incident: asObject(asObject(response.payload, "incident response").incident, "incident") };
}

export async function resolveIncident(input: WithSecrets<ResolveIncidentInput>): Promise<IncidentOutput> {
  const response = await new PagerDutyClient(input).resolveIncident(input);
  return { success: true, incident: asObject(asObject(response.payload, "incident response").incident, "incident") };
}

function asObject(value: unknown, kind: string): JsonObject {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error(`PagerDuty ${kind} must be an object`);
  return value as JsonObject;
}

function asArray(value: unknown, kind: string): unknown[] {
  if (!Array.isArray(value)) throw new Error(`PagerDuty ${kind} must be an array`);
  return value;
}

function asNumber(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 ? value : fallback;
}

export type { ListResponse };
