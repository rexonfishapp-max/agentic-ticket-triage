import cors from "cors";
import express from "express";
import { tickets, audit } from "./data.js";
import { runMockTriage } from "./triageEngine.js";
import type { AnalyticsSummary, Status } from "../shared/types.js";

const app = express();
const port = Number(process.env.PORT ?? 4873);

app.use(cors());
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "agentic-ticket-triage-api" });
});

app.get("/api/tickets", (_req, res) => {
  res.json(tickets);
});

app.get("/api/tickets/:id", (req, res) => {
  const ticket = tickets.find((item) => item.id === req.params.id);

  if (!ticket) {
    res.status(404).json({ error: "Ticket not found" });
    return;
  }

  res.json(ticket);
});

app.post("/api/tickets/:id/triage", (req, res) => {
  const ticket = tickets.find((item) => item.id === req.params.id);

  if (!ticket) {
    res.status(404).json({ error: "Ticket not found" });
    return;
  }

  const decision = runMockTriage(ticket);
  ticket.triage = decision;
  applyDecision(ticket);
  ticket.status = "Needs Approval";
  ticket.auditLog.unshift(
    audit(
      ticket.id,
      "AI Agent",
      "Triage completed",
      `${decision.suggestedTeam} route recommended with ${decision.confidence}% confidence.`,
      0
    )
  );

  res.json(ticket);
});

app.post("/api/tickets/:id/approve", (req, res) => {
  const ticket = tickets.find((item) => item.id === req.params.id);

  if (!ticket) {
    res.status(404).json({ error: "Ticket not found" });
    return;
  }

  if (!ticket.triage) {
    ticket.triage = runMockTriage(ticket);
    applyDecision(ticket);
    ticket.auditLog.unshift(
      audit(
        ticket.id,
        "AI Agent",
        "Triage completed",
        `${ticket.triage.suggestedTeam} route recommended with ${ticket.triage.confidence}% confidence.`,
        0
      )
    );
  }

  const nextStatus: Status = req.body?.routeNow === false ? "Approved" : "Routed";
  ticket.status = nextStatus;
  ticket.auditLog.unshift(
    audit(
      ticket.id,
      "Human Approver",
      nextStatus === "Routed" ? "Routing approved" : "Approval recorded",
      `${ticket.triage.suggestedTeam} routing approved after human review.`,
      0
    )
  );

  res.json(ticket);
});

app.get("/api/analytics", (_req, res) => {
  const summary: AnalyticsSummary = {
    totalTickets: tickets.length,
    highPriorityTickets: tickets.filter((ticket) =>
      ["Critical", "High"].includes(ticket.priority)
    ).length,
    slaRisks: tickets.filter((ticket) => ["Severe", "Elevated"].includes(ticket.slaRisk)).length,
    automationRate: Math.round(
      (tickets.filter((ticket) => ticket.status === "Routed").length / tickets.length) * 100
    )
  };

  res.json(summary);
});

app.listen(port, () => {
  console.log(`Agentic ticket triage API listening on http://127.0.0.1:${port}`);
});

function applyDecision(ticket: (typeof tickets)[number]) {
  if (!ticket.triage) {
    return;
  }

  ticket.category = ticket.triage.category;
  ticket.priority = ticket.triage.urgency;
  ticket.slaRisk = ticket.triage.slaRisk;
}
