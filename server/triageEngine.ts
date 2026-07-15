import type {
  Category,
  Priority,
  ReasoningStep,
  SlaRisk,
  Team,
  TicketRecord,
  TriageDecision
} from "../shared/types.js";

const categorySignals: Array<{
  category: Category;
  team: Team;
  keywords: string[];
}> = [
  {
    category: "Security",
    team: "SecOps",
    keywords: ["breach", "mfa", "phishing", "malware", "suspicious", "security", "token"]
  },
  {
    category: "Cloud Infrastructure",
    team: "CloudOps",
    keywords: ["aws", "azure", "kubernetes", "cluster", "compute", "storage", "latency"]
  },
  {
    category: "Network",
    team: "NetOps",
    keywords: ["vpn", "dns", "packet", "firewall", "routing", "network", "connectivity"]
  },
  {
    category: "Application",
    team: "App Reliability",
    keywords: ["api", "deploy", "error", "checkout", "application", "service", "500"]
  },
  {
    category: "Identity Access",
    team: "IAM",
    keywords: ["login", "sso", "role", "access", "permission", "identity", "account"]
  },
  {
    category: "Data Platform",
    team: "DataOps",
    keywords: ["database", "warehouse", "etl", "pipeline", "replication", "backup", "data"]
  }
];

const severitySignals = [
  { priority: "Critical" as const, terms: ["outage", "down", "production", "breach", "blocked"] },
  { priority: "High" as const, terms: ["degraded", "failure", "critical", "urgent", "unable"] },
  { priority: "Medium" as const, terms: ["intermittent", "slow", "warning", "retry", "partial"] }
];

export function runMockTriage(ticket: TicketRecord): TriageDecision {
  const corpus = `${ticket.subject} ${ticket.description} ${ticket.tags.join(" ")}`.toLowerCase();
  const categoryMatch = categorySignals
    .map((signal) => ({
      ...signal,
      score: signal.keywords.filter((keyword) => corpus.includes(keyword)).length
    }))
    .sort((a, b) => b.score - a.score)[0];

  const category = categoryMatch.score > 0 ? categoryMatch.category : ticket.category;
  const suggestedTeam = categoryMatch.score > 0 ? categoryMatch.team : teamForCategory(ticket.category);
  const urgency = inferPriority(corpus, ticket.priority, ticket.customer.tier);
  const slaRisk = inferSlaRisk(urgency, ticket.customer.tier, corpus);
  const confidence = Math.min(96, 72 + categoryMatch.score * 5 + priorityWeight(urgency) * 3);
  const nextAction = nextActionFor(category, urgency, slaRisk, ticket.affectedService);
  const createdAt = new Date().toISOString();

  return {
    ticketId: ticket.id,
    category,
    urgency,
    suggestedTeam,
    confidence,
    slaRisk,
    nextAction,
    responseDraft: responseFor(ticket, suggestedTeam, urgency, nextAction),
    reasoning: buildReasoning(ticket, category, urgency, suggestedTeam, slaRisk, confidence),
    createdAt,
    modelMode: "mock-ai-fallback"
  };
}

function inferPriority(corpus: string, fallback: Priority, tier: string): Priority {
  for (const signal of severitySignals) {
    if (signal.terms.some((term) => corpus.includes(term))) {
      return signal.priority;
    }
  }

  if (tier === "Platinum" && fallback === "Medium") {
    return "High";
  }

  return fallback;
}

function inferSlaRisk(priority: Priority, tier: string, corpus: string): SlaRisk {
  if (priority === "Critical" || corpus.includes("sla breach")) {
    return "Severe";
  }

  if (priority === "High" && tier !== "Silver") {
    return "Elevated";
  }

  if (priority === "Medium" || corpus.includes("degraded")) {
    return "Watch";
  }

  return "Normal";
}

function teamForCategory(category: Category): Team {
  const match = categorySignals.find((signal) => signal.category === category);
  return match?.team ?? "App Reliability";
}

function priorityWeight(priority: Priority): number {
  const weights: Record<Priority, number> = { Critical: 4, High: 3, Medium: 2, Low: 1 };
  return weights[priority];
}

function nextActionFor(
  category: Category,
  priority: Priority,
  slaRisk: SlaRisk,
  service: string
): string {
  if (priority === "Critical" || slaRisk === "Severe") {
    return `Open a major-incident bridge, page the ${teamForCategory(category)} lead, and begin impact containment for ${service}.`;
  }

  if (priority === "High") {
    return `Assign to ${teamForCategory(category)} with a 30-minute response target and request recent change history for ${service}.`;
  }

  return `Route to ${teamForCategory(category)} for standard investigation and attach the extracted service context for ${service}.`;
}

function responseFor(ticket: TicketRecord, team: Team, urgency: Priority, action: string): string {
  return `Hi ${ticket.customer.name},\n\nWe received your request about ${ticket.affectedService} and completed the initial triage. The issue has been classified as ${urgency.toLowerCase()} priority and is being prepared for ${team} review.\n\nNext step: ${action}\n\nWe will keep the ticket updated as the investigation progresses.`;
}

function buildReasoning(
  ticket: TicketRecord,
  category: Category,
  urgency: Priority,
  suggestedTeam: Team,
  slaRisk: SlaRisk,
  confidence: number
): ReasoningStep[] {
  return [
    {
      title: "Parsed intake context",
      detail: `Extracted affected service, customer tier, ticket tags, and timestamps from ${ticket.id}.`,
      signal: "intake"
    },
    {
      title: "Classified issue pattern",
      detail: `Matched ticket language and tags to ${category} support operations.`,
      signal: "classification"
    },
    {
      title: "Assessed urgency and SLA exposure",
      detail: `${urgency} urgency with ${slaRisk.toLowerCase()} SLA risk based on impact signals and ${ticket.customer.tier} customer tier.`,
      signal: "sla"
    },
    {
      title: "Selected routing owner",
      detail: `Recommended ${suggestedTeam} as accountable resolver with ${confidence}% confidence.`,
      signal: "routing"
    },
    {
      title: "Drafted customer communication",
      detail: "Generated a response draft that confirms receipt, explains next action, and avoids overcommitting before approval.",
      signal: "response"
    }
  ];
}
