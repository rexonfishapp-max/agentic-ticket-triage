export type Priority = "Critical" | "High" | "Medium" | "Low";

export type Category =
  | "Cloud Infrastructure"
  | "Security"
  | "Network"
  | "Application"
  | "Identity Access"
  | "Data Platform";

export type Status =
  | "New"
  | "Triaged"
  | "Needs Approval"
  | "Approved"
  | "Routed";

export type SlaRisk = "Severe" | "Elevated" | "Watch" | "Normal";

export type Team =
  | "CloudOps"
  | "SecOps"
  | "NetOps"
  | "App Reliability"
  | "IAM"
  | "DataOps";

export interface Customer {
  name: string;
  company: string;
  tier: "Platinum" | "Gold" | "Silver";
}

export interface Ticket {
  id: string;
  subject: string;
  description: string;
  customer: Customer;
  receivedAt: string;
  status: Status;
  priority: Priority;
  category: Category;
  slaRisk: SlaRisk;
  tags: string[];
  affectedService: string;
}

export interface ReasoningStep {
  title: string;
  detail: string;
  signal: "intake" | "classification" | "sla" | "routing" | "response";
}

export interface TriageDecision {
  ticketId: string;
  category: Category;
  urgency: Priority;
  suggestedTeam: Team;
  confidence: number;
  slaRisk: SlaRisk;
  nextAction: string;
  responseDraft: string;
  reasoning: ReasoningStep[];
  createdAt: string;
  modelMode: "mock-ai-fallback";
}

export interface AuditEvent {
  id: string;
  ticketId: string;
  actor: "System" | "AI Agent" | "Human Approver";
  action: string;
  details: string;
  timestamp: string;
}

export interface TicketRecord extends Ticket {
  triage?: TriageDecision;
  auditLog: AuditEvent[];
}

export interface AnalyticsSummary {
  totalTickets: number;
  highPriorityTickets: number;
  slaRisks: number;
  automationRate: number;
}
