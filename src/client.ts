import type {
  AcknowledgeIncidentInput,
  CreateIncidentInput,
  ListIncidentsInput,
  PagerDutySecrets,
  ResolveIncidentInput,
} from "./schemas";

export const PAGERDUTY_API_URL = "https://api.pagerduty.com";

type JsonObject = Record<string, unknown>;
type ResponseData = { payload: unknown; headers: Headers; status: number };

type RequestOptions = {
  method?: "GET" | "POST" | "PUT";
  query?: Array<[string, string | number | undefined]>;
  body?: unknown;
  fromEmail?: string;
};

export class PagerDutyClient {
  constructor(
    private readonly secrets: PagerDutySecrets,
    private readonly fetchFn: typeof fetch = fetch,
    private readonly baseUrl = PAGERDUTY_API_URL,
  ) {
    if (!secrets.apiToken.trim()) throw new Error("PagerDuty apiToken secret is required");
    validateBaseUrl(baseUrl);
  }

  listIncidents(input: ListIncidentsInput) {
    const query: Array<[string, string | number | undefined]> = [
      ...input.statuses.map((value) => ["statuses[]", value] as [string, string]),
      ["service_ids[]", input.serviceId],
      ["urgency", input.urgency],
      ["sort_by", input.sortBy],
      ["limit", input.limit],
      ["offset", input.offset],
    ];
    return this.request("incidents", { query });
  }

  getIncident(incidentId: string) {
    return this.request(["incidents", incidentId]);
  }

  createIncident(input: CreateIncidentInput) {
    return this.request("incidents", {
      method: "POST",
      fromEmail: input.fromEmail,
      body: {
        incident: {
          type: "incident",
          title: input.title,
          service: { id: input.serviceId, type: "service_reference" },
          urgency: input.urgency,
          ...(input.body ? { body: { type: "incident_body", details: input.body } } : {}),
        },
      },
    });
  }

  acknowledgeIncident(input: AcknowledgeIncidentInput) {
    return this.updateIncident(input.incidentId, "acknowledged", input.fromEmail);
  }

  resolveIncident(input: ResolveIncidentInput) {
    return this.updateIncident(input.incidentId, "resolved", input.fromEmail, input.resolution);
  }

  private updateIncident(incidentId: string, status: "acknowledged" | "resolved", fromEmail: string, resolution?: string) {
    return this.request(["incidents", incidentId], {
      method: "PUT",
      fromEmail,
      body: {
        incident: {
          type: "incident_reference",
          status,
          ...(resolution ? { resolution } : {}),
        },
      },
    });
  }

  private async request(path: string | string[], options: RequestOptions = {}): Promise<ResponseData> {
    const segments = Array.isArray(path) ? path : [path];
    const url = new URL(segments.map(encodeURIComponent).join("/"), `${this.baseUrl.replace(/\/+$/, "")}/`);
    for (const [key, value] of options.query ?? []) {
      if (value !== undefined && value !== "") url.searchParams.append(key, String(value));
    }

    const headers: Record<string, string> = {
      Accept: "application/vnd.pagerduty+json;version=2",
      Authorization: `Token token=${this.secrets.apiToken}`,
    };
    if (options.body !== undefined) headers["Content-Type"] = "application/json";
    if (options.fromEmail) headers.From = options.fromEmail;

    const response = await this.fetchFn(url, {
      method: options.method ?? "GET",
      headers,
      ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
    });
    const payload = await parseJson(response, url.pathname);
    if (!response.ok) throw new Error(`PagerDuty ${options.method ?? "GET"} ${url.pathname} failed: ${errorMessage(payload, response.statusText)}`);
    return { payload, headers: response.headers, status: response.status };
  }
}

function validateBaseUrl(value: string) {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error("PagerDuty base URL must be a valid HTTP(S) URL");
  }
  if ((url.protocol !== "https:" && url.protocol !== "http:") || url.username || url.password || url.search || url.hash) {
    throw new Error("PagerDuty base URL must be an HTTP(S) URL without credentials, query parameters, or fragments");
  }
}

async function parseJson(response: Response, path: string): Promise<unknown> {
  const text = await response.text();
  if (!text) return {};
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new Error(`Invalid JSON from PagerDuty ${path}`);
  }
}

function errorMessage(value: unknown, fallback: string) {
  if (value && typeof value === "object") {
    const record = value as JsonObject;
    for (const key of ["message", "error", "detail"]) {
      if (typeof record[key] === "string" && record[key]) return record[key] as string;
    }
    if (Array.isArray(record.errors) && record.errors.length > 0) return record.errors.join(", ");
  }
  return fallback || "request failed";
}
