import { afterEach, describe, expect, it, vi } from "vitest";
import { createIncident, getIncident, listIncidents, acknowledgeIncident, resolveIncident } from "./operations";
import { secretSchema } from "./schemas";

const secrets = { apiToken: "unit-test-token" };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

afterEach(() => vi.restoreAllMocks());

describe("PagerDuty schemas", () => {
  it("requires a non-empty API token", () => {
    expect(() => secretSchema.parse({ apiToken: "" })).toThrow();
    expect(secretSchema.parse(secrets)).toEqual(secrets);
  });
});

describe("PagerDuty operations", () => {
  it("constructs an incident list query with token authentication and pagination", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      json({ incidents: [{ id: "P1", title: "Database down" }], limit: 10, offset: 20, total: 31, more: true }),
    );

    await expect(
      listIncidents({
        ...secrets,
        statuses: ["triggered", "acknowledged"],
        serviceId: "PSERVICE",
        urgency: "high",
        sortBy: "created_at:desc",
        limit: 10,
        offset: 20,
      }),
    ).resolves.toEqual({
      success: true,
      incidents: [{ id: "P1", title: "Database down" }],
      limit: 10,
      offset: 20,
      total: 31,
      more: true,
      nextOffset: 30,
    });

    const [url, init] = fetchMock.mock.calls[0]!;
    const parsed = new URL(String(url));
    expect(parsed.pathname).toBe("/incidents");
    expect(parsed.searchParams.getAll("statuses[]")).toEqual(["triggered", "acknowledged"]);
    expect(parsed.searchParams.get("service_ids[]")).toBe("PSERVICE");
    expect(parsed.searchParams.get("urgency")).toBe("high");
    expect(parsed.searchParams.get("sort_by")).toBe("created_at:desc");
    expect(parsed.searchParams.get("limit")).toBe("10");
    expect(parsed.searchParams.get("offset")).toBe("20");
    expect(init?.headers).toMatchObject({
      Accept: "application/vnd.pagerduty+json;version=2",
      Authorization: "Token token=unit-test-token",
    });
  });

  it("creates, acknowledges, and resolves incidents with the From header", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(json({ incident: { id: "P1", status: "triggered" } }))
      .mockResolvedValueOnce(json({ incident: { id: "P1", status: "acknowledged" } }))
      .mockResolvedValueOnce(json({ incident: { id: "P1", status: "resolved" } }));

    await expect(
      createIncident({ ...secrets, title: "Database down", serviceId: "PSERVICE", urgency: "high", fromEmail: "oncall@example.com", body: "Primary database is unavailable." }),
    ).resolves.toEqual({ success: true, incident: { id: "P1", status: "triggered" } });
    await expect(acknowledgeIncident({ ...secrets, incidentId: "P1", fromEmail: "oncall@example.com" })).resolves.toEqual({ success: true, incident: { id: "P1", status: "acknowledged" } });
    await expect(resolveIncident({ ...secrets, incidentId: "P1", fromEmail: "oncall@example.com", resolution: "Database recovered." })).resolves.toEqual({ success: true, incident: { id: "P1", status: "resolved" } });

    const [createUrl, createInit] = fetchMock.mock.calls[0]!;
    expect(new URL(String(createUrl)).pathname).toBe("/incidents");
    expect(createInit?.method).toBe("POST");
    expect(createInit?.headers).toMatchObject({ From: "oncall@example.com" });
    expect(JSON.parse(String(createInit?.body))).toEqual({
      incident: {
        type: "incident",
        title: "Database down",
        service: { id: "PSERVICE", type: "service_reference" },
        urgency: "high",
        body: { type: "incident_body", details: "Primary database is unavailable." },
      },
    });

    const [, acknowledgeInit] = fetchMock.mock.calls[1]!;
    expect(acknowledgeInit?.method).toBe("PUT");
    expect(JSON.parse(String(acknowledgeInit?.body))).toEqual({ incident: { type: "incident_reference", status: "acknowledged" } });

    const [, resolveInit] = fetchMock.mock.calls[2]!;
    expect(resolveInit?.method).toBe("PUT");
    expect(JSON.parse(String(resolveInit?.body))).toEqual({ incident: { type: "incident_reference", status: "resolved", resolution: "Database recovered." } });
  });

  it("retrieves one incident and reports API, JSON, and shape failures", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(json({ incident: { id: "P1", title: "Database down" } }))
      .mockResolvedValueOnce(json({ error: "permission denied" }, 403))
      .mockResolvedValueOnce(new Response("not-json", { status: 502 }))
      .mockResolvedValueOnce(json({ incident: "not-an-object" }));

    await expect(getIncident({ ...secrets, incidentId: "P1" })).resolves.toEqual({ success: true, incident: { id: "P1", title: "Database down" } });
    await expect(getIncident({ ...secrets, incidentId: "P1" })).rejects.toThrow(/permission denied/);
    await expect(getIncident({ ...secrets, incidentId: "P1" })).rejects.toThrow(/Invalid JSON/);
    await expect(getIncident({ ...secrets, incidentId: "P1" })).rejects.toThrow(/incident must be an object/);
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  it("rejects malformed list payloads", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(json({ incidents: "not-an-array" }));
    await expect(listIncidents({ ...secrets, statuses: ["triggered"], limit: 1, offset: 0, sortBy: "created_at:desc" })).rejects.toThrow(/incidents must be an array/);
  });
});
