# PagerDuty for FastGPT

FastGPT tool suite for PagerDuty incident operations. It supports incident investigation and the controlled lifecycle actions needed by an operations workflow: create, acknowledge, and resolve incidents.

## Tools

- **List Incidents**: filter incidents by status, service, urgency, and sort order with offset pagination.
- **Get Incident**: retrieve one incident by ID.
- **Create Incident**: create a triggered incident for a PagerDuty service.
- **Acknowledge Incident**: move a triggered incident to acknowledged.
- **Resolve Incident**: resolve an incident, optionally recording a resolution note.

Mutating tools require a `fromEmail` input. It is sent as PagerDuty's `From` header so the API can attribute the action to a PagerDuty user.

## Secret

Configure one FastGPT secret:

- `apiToken`: a PagerDuty REST API token with the least privilege needed for the selected operations. The token is sent only in the `Authorization` header and is never returned in tool output.

The plugin uses PagerDuty's API v2 endpoint at `https://api.pagerduty.com`. Service IDs are accepted as inputs; use PagerDuty's service API or console to find the target service ID.

## Local verification

```bash
corepack pnpm install
corepack pnpm test
corepack pnpm type-check
corepack pnpm build
corepack pnpm check
corepack pnpm pack
```

Tests mock PagerDuty responses and cover request construction, token authentication, `From` attribution, response normalization, pagination, API errors, malformed JSON, and malformed payloads. No live PagerDuty credential integration test was performed.
