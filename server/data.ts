import type { AuditEvent, TicketRecord } from "../shared/types.js";
import { runMockTriage } from "./triageEngine.js";

const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();

export const tickets: TicketRecord[] = [
  {
    id: "MS-1048",
    subject: "Production checkout API returning intermittent 500 errors",
    description:
      "Checkout API has been failing intermittently since the last deploy. Premium customers are reporting blocked purchases and elevated latency.",
    customer: { name: "Maya", company: "Northstar Retail", tier: "Platinum" },
    receivedAt: minutesAgo(18),
    status: "Needs Approval",
    priority: "High",
    category: "Application",
    slaRisk: "Elevated",
    tags: ["api", "production", "checkout", "degraded"],
    affectedService: "Checkout API",
    auditLog: seedAudit("MS-1048", "Ticket ingested from support inbox", 18)
  },
  {
    id: "MS-1049",
    subject: "Suspicious admin login attempts and MFA fatigue reports",
    description:
      "Multiple users report repeated MFA prompts and a suspicious admin token was seen from an unfamiliar region.",
    customer: { name: "Jon", company: "FinPro Mutual", tier: "Gold" },
    receivedAt: minutesAgo(36),
    status: "Triaged",
    priority: "Critical",
    category: "Security",
    slaRisk: "Severe",
    tags: ["security", "mfa", "token", "urgent"],
    affectedService: "Identity Provider",
    auditLog: seedAudit("MS-1049", "Security keywords detected during intake", 35)
  },
  {
    id: "MS-1050",
    subject: "VPN connectivity dropping for remote engineering team",
    description:
      "Remote users are losing VPN sessions every few minutes. DNS resolution appears inconsistent after the firewall policy change.",
    customer: { name: "Priya", company: "HelioGrid Energy", tier: "Gold" },
    receivedAt: minutesAgo(72),
    status: "New",
    priority: "Medium",
    category: "Network",
    slaRisk: "Watch",
    tags: ["vpn", "dns", "firewall", "connectivity"],
    affectedService: "Corporate VPN",
    auditLog: seedAudit("MS-1050", "Ticket ingested from customer portal", 72)
  },
  {
    id: "MS-1051",
    subject: "Data warehouse replication lag after overnight ETL",
    description:
      "Analytics dashboards are delayed by two hours. The ETL pipeline completed, but replication lag continues to grow.",
    customer: { name: "Elena", company: "CivicMetrics", tier: "Silver" },
    receivedAt: minutesAgo(126),
    status: "New",
    priority: "Medium",
    category: "Data Platform",
    slaRisk: "Watch",
    tags: ["warehouse", "etl", "replication", "data"],
    affectedService: "Analytics Warehouse",
    auditLog: seedAudit("MS-1051", "Ticket ingested from email connector", 126)
  },
  {
    id: "MS-1052",
    subject: "Kubernetes node pool exhausted during monthly reporting",
    description:
      "Batch workloads are pending because the cluster node pool has no available capacity. Customer requests proactive scaling guidance.",
    customer: { name: "Sam", company: "Atlas Logistics", tier: "Platinum" },
    receivedAt: minutesAgo(214),
    status: "Routed",
    priority: "High",
    category: "Cloud Infrastructure",
    slaRisk: "Elevated",
    tags: ["kubernetes", "cluster", "compute", "capacity"],
    affectedService: "Managed Kubernetes",
    auditLog: [
      ...seedAudit("MS-1052", "Ticket ingested from monitoring alert", 214),
      audit("MS-1052", "AI Agent", "Triage completed", "CloudOps route recommended with 91% confidence.", 211),
      audit("MS-1052", "Human Approver", "Routing approved", "Approved route to CloudOps.", 207)
    ]
  }
];

export function audit(
  ticketId: string,
  actor: AuditEvent["actor"],
  action: string,
  details: string,
  minutes: number
): AuditEvent {
  const timestamp = minutesAgo(minutes);

  return {
    id: `${ticketId}-${actor}-${action}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`.replace(
      /\s+/g,
      "-"
    ),
    ticketId,
    actor,
    action,
    details,
    timestamp
  };
}

function seedAudit(ticketId: string, details: string, minutes: number): AuditEvent[] {
  return [
    audit(ticketId, "System", "Ticket received", details, minutes),
    audit(ticketId, "System", "Workflow queued", "Awaiting agentic triage workflow execution.", minutes - 1)
  ];
}

for (const ticket of tickets) {
  if (ticket.status !== "New") {
    ticket.triage = runMockTriage(ticket);
    ticket.category = ticket.triage.category;
    ticket.priority = ticket.triage.urgency;
    ticket.slaRisk = ticket.triage.slaRisk;

    if (!ticket.auditLog.some((event) => event.actor === "AI Agent")) {
      ticket.auditLog.unshift(
        audit(
          ticket.id,
          "AI Agent",
          "Triage completed",
          `${ticket.triage.suggestedTeam} route recommended with ${ticket.triage.confidence}% confidence.`,
          2
        )
      );
    }
  }
}
