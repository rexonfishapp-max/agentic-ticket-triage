# Agentic Ticket Triage

An AI engineering portfolio project that demonstrates business process automation for managed services support operations. The app uses a full-stack dashboard to receive support tickets, run a mock agentic triage workflow, draft a customer response, and require human approval before routing.

## What It Shows

- Agentic AI workflow orchestration for service management
- Ticket urgency, category, team routing, SLA risk, and confidence scoring
- Reasoning steps, response draft, approval flow, and audit trail
- Mock AI fallback that works without an API key
- Portfolio-ready SaaS operations dashboard

## Run Locally

```bash
npm install
npm run dev
```

The React app runs on `http://127.0.0.1:5173` and proxies API requests to the Express server on `http://127.0.0.1:4873`.

## API Surface

- `GET /api/tickets`
- `GET /api/tickets/:id`
- `POST /api/tickets/:id/triage`
- `POST /api/tickets/:id/approve`
- `GET /api/analytics`

The triage engine is intentionally deterministic and explainable so the demo is reliable in portfolio walkthroughs.
