import {
  Activity,
  AlertTriangle,
  BarChart3,
  Bot,
  CheckCircle2,
  Clock,
  FileText,
  GitBranch,
  Inbox,
  Loader2,
  RefreshCw,
  Route,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Users
} from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { approveRouting, fetchAnalytics, fetchTickets, runTriage } from "./lib/api";
import type {
  AnalyticsSummary,
  AuditEvent,
  Category,
  Priority,
  SlaRisk,
  Status,
  TicketRecord
} from "../shared/types";

const priorities: Array<Priority | "All"> = ["All", "Critical", "High", "Medium", "Low"];
const categories: Array<Category | "All"> = [
  "All",
  "Application",
  "Cloud Infrastructure",
  "Security",
  "Network",
  "Identity Access",
  "Data Platform"
];
const slaRisks: Array<SlaRisk | "All"> = ["All", "Severe", "Elevated", "Watch", "Normal"];
const statuses: Array<Status | "All"> = [
  "All",
  "New",
  "Triaged",
  "Needs Approval",
  "Approved",
  "Routed"
];

type FilterState = {
  query: string;
  priority: Priority | "All";
  category: Category | "All";
  slaRisk: SlaRisk | "All";
  status: Status | "All";
};

const initialFilters: FilterState = {
  query: "",
  priority: "All",
  category: "All",
  slaRisk: "All",
  status: "All"
};

export default function App() {
  const [tickets, setTickets] = useState<TicketRecord[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsSummary>({
    totalTickets: 0,
    highPriorityTickets: 0,
    slaRisks: 0,
    automationRate: 0
  });
  const [selectedId, setSelectedId] = useState<string>("");
  const [filters, setFilters] = useState<FilterState>(initialFilters);
  const [isLoading, setIsLoading] = useState(true);
  const [isWorking, setIsWorking] = useState(false);
  const [error, setError] = useState<string>("");

  useEffect(() => {
    void loadData();
  }, []);

  async function loadData() {
    setIsLoading(true);
    setError("");

    try {
      const [ticketData, analyticsData] = await Promise.all([fetchTickets(), fetchAnalytics()]);
      setTickets(ticketData);
      setAnalytics(analyticsData);
      setSelectedId((current) => current || ticketData[0]?.id || "");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to load demo data.");
    } finally {
      setIsLoading(false);
    }
  }

  const filteredTickets = useMemo(() => {
    const query = filters.query.trim().toLowerCase();

    return tickets.filter((ticket) => {
      const matchesQuery =
        query.length === 0 ||
        [ticket.id, ticket.subject, ticket.customer.company, ticket.affectedService]
          .join(" ")
          .toLowerCase()
          .includes(query);

      return (
        matchesQuery &&
        (filters.priority === "All" || ticket.priority === filters.priority) &&
        (filters.category === "All" || ticket.category === filters.category) &&
        (filters.slaRisk === "All" || ticket.slaRisk === filters.slaRisk) &&
        (filters.status === "All" || ticket.status === filters.status)
      );
    });
  }, [filters, tickets]);

  const selectedTicket = useMemo(
    () => tickets.find((ticket) => ticket.id === selectedId) ?? filteredTickets[0],
    [filteredTickets, selectedId, tickets]
  );

  async function handleTriage(ticketId: string) {
    setIsWorking(true);
    setError("");

    try {
      const updatedTicket = await runTriage(ticketId);
      setTickets((current) => replaceTicket(current, updatedTicket));
      setSelectedId(updatedTicket.id);
      await refreshAnalytics();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Triage failed.");
    } finally {
      setIsWorking(false);
    }
  }

  async function handleApprove(ticketId: string) {
    setIsWorking(true);
    setError("");

    try {
      const updatedTicket = await approveRouting(ticketId);
      setTickets((current) => replaceTicket(current, updatedTicket));
      setSelectedId(updatedTicket.id);
      await refreshAnalytics();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Approval failed.");
    } finally {
      setIsWorking(false);
    }
  }

  async function refreshAnalytics() {
    const analyticsData = await fetchAnalytics();
    setAnalytics(analyticsData);
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <div>
          <p className="eyebrow">Managed services automation</p>
          <h1>Agentic Ticket Triage</h1>
          <p className="header-copy">
            AI workflow optimization for support intake, SLA protection, customer response, and
            team routing.
          </p>
        </div>
        <div className="topbar-actions">
          <span className="mode-pill">
            <Bot size={16} aria-hidden="true" />
            Mock AI fallback
          </span>
          <button className="icon-button" onClick={loadData} title="Refresh data" type="button">
            <RefreshCw size={18} aria-hidden="true" />
          </button>
        </div>
      </header>

      {error ? <div className="error-banner">{error}</div> : null}

      <section className="analytics-grid" aria-label="Operations analytics">
        <MetricCard
          icon={<Inbox size={18} />}
          label="Total Tickets"
          value={analytics.totalTickets.toString()}
          detail="Active managed services queue"
        />
        <MetricCard
          icon={<AlertTriangle size={18} />}
          label="High Priority"
          value={analytics.highPriorityTickets.toString()}
          detail="Critical or high urgency"
        />
        <MetricCard
          icon={<Clock size={18} />}
          label="SLA Risks"
          value={analytics.slaRisks.toString()}
          detail="Severe or elevated exposure"
        />
        <MetricCard
          icon={<BarChart3 size={18} />}
          label="Automation Rate"
          value={`${analytics.automationRate}%`}
          detail="Approved and routed by workflow"
        />
      </section>

      <section className="workspace-grid">
        <aside className="queue-panel" aria-label="Ticket inbox">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Ticket inbox</p>
              <h2>Queue</h2>
            </div>
            <span className="count-badge">{filteredTickets.length}</span>
          </div>

          <div className="search-box">
            <Search size={16} aria-hidden="true" />
            <input
              aria-label="Search tickets"
              onChange={(event) => setFilters({ ...filters, query: event.target.value })}
              placeholder="Search ticket, company, service"
              type="search"
              value={filters.query}
            />
          </div>

          <div className="filter-stack">
            <FilterSelect
              icon={<AlertTriangle size={15} />}
              label="Priority"
              onChange={(value) => setFilters({ ...filters, priority: value as FilterState["priority"] })}
              options={priorities}
              value={filters.priority}
            />
            <FilterSelect
              icon={<GitBranch size={15} />}
              label="Category"
              onChange={(value) => setFilters({ ...filters, category: value as FilterState["category"] })}
              options={categories}
              value={filters.category}
            />
            <FilterSelect
              icon={<Clock size={15} />}
              label="SLA"
              onChange={(value) => setFilters({ ...filters, slaRisk: value as FilterState["slaRisk"] })}
              options={slaRisks}
              value={filters.slaRisk}
            />
            <FilterSelect
              icon={<Activity size={15} />}
              label="Status"
              onChange={(value) => setFilters({ ...filters, status: value as FilterState["status"] })}
              options={statuses}
              value={filters.status}
            />
          </div>

          <div className="ticket-list">
            {isLoading ? (
              <div className="loading-state">
                <Loader2 className="spin" size={18} aria-hidden="true" />
                Loading queue
              </div>
            ) : null}
            {filteredTickets.map((ticket) => (
              <button
                className={`ticket-row ${ticket.id === selectedTicket?.id ? "is-active" : ""}`}
                key={ticket.id}
                onClick={() => setSelectedId(ticket.id)}
                type="button"
              >
                <span className="ticket-row-top">
                  <strong>{ticket.id}</strong>
                  <Badge tone={priorityTone(ticket.priority)}>{ticket.priority}</Badge>
                </span>
                <span className="ticket-subject">{ticket.subject}</span>
                <span className="ticket-meta">
                  {ticket.customer.company} · {ticket.affectedService}
                </span>
                <span className="ticket-row-bottom">
                  <Badge tone={slaTone(ticket.slaRisk)}>{ticket.slaRisk} SLA</Badge>
                  <Badge tone="slate">{ticket.status}</Badge>
                </span>
              </button>
            ))}
          </div>
        </aside>

        {selectedTicket ? (
          <>
            <section className="triage-panel" aria-label="AI triage panel">
              <TicketHeader ticket={selectedTicket} />
              <TriagePanel
                isWorking={isWorking}
                onApprove={() => handleApprove(selectedTicket.id)}
                onTriage={() => handleTriage(selectedTicket.id)}
                ticket={selectedTicket}
              />
              <ResponseDraft ticket={selectedTicket} />
            </section>

            <aside className="audit-panel" aria-label="Audit and timeline">
              <Timeline ticket={selectedTicket} />
              <AuditTrail events={selectedTicket.auditLog} />
            </aside>
          </>
        ) : (
          <section className="empty-state">
            <Inbox size={28} aria-hidden="true" />
            Select a ticket from the queue.
          </section>
        )}
      </section>
    </main>
  );
}

function MetricCard({
  icon,
  label,
  value,
  detail
}: {
  icon: ReactNode;
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <article className="metric-card">
      <div className="metric-icon">{icon}</div>
      <div>
        <p>{label}</p>
        <strong>{value}</strong>
        <span>{detail}</span>
      </div>
    </article>
  );
}

function FilterSelect({
  icon,
  label,
  options,
  value,
  onChange
}: {
  icon: ReactNode;
  label: string;
  options: string[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="filter-select">
      <span>
        {icon}
        {label}
      </span>
      <select onChange={(event) => onChange(event.target.value)} value={value}>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  );
}

function TicketHeader({ ticket }: { ticket: TicketRecord }) {
  return (
    <article className="ticket-detail">
      <div className="detail-topline">
        <div>
          <p className="eyebrow">{ticket.customer.company}</p>
          <h2>{ticket.subject}</h2>
        </div>
        <Badge tone="blue">{ticket.customer.tier}</Badge>
      </div>
      <p className="ticket-description">{ticket.description}</p>
      <div className="detail-grid">
        <DetailItem label="Affected service" value={ticket.affectedService} />
        <DetailItem label="Customer contact" value={ticket.customer.name} />
        <DetailItem label="Category" value={ticket.category} />
        <DetailItem label="Current status" value={ticket.status} />
      </div>
    </article>
  );
}

function TriagePanel({
  ticket,
  isWorking,
  onTriage,
  onApprove
}: {
  ticket: TicketRecord;
  isWorking: boolean;
  onTriage: () => void;
  onApprove: () => void;
}) {
  const decision = ticket.triage;

  return (
    <article className="ai-panel">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Agent reasoning</p>
          <h2>AI Triage Panel</h2>
        </div>
        <Badge tone={decision ? "green" : "slate"}>
          {decision ? `${decision.confidence}% confidence` : "Awaiting run"}
        </Badge>
      </div>

      <div className="decision-grid">
        <DecisionTile icon={<GitBranch size={17} />} label="Category" value={decision?.category ?? ticket.category} />
        <DecisionTile
          icon={<AlertTriangle size={17} />}
          label="Urgency"
          value={decision?.urgency ?? ticket.priority}
        />
        <DecisionTile
          icon={<Users size={17} />}
          label="Team"
          value={decision?.suggestedTeam ?? "Pending"}
        />
        <DecisionTile
          icon={<Clock size={17} />}
          label="SLA Risk"
          value={decision?.slaRisk ?? ticket.slaRisk}
        />
      </div>

      <div className="next-action">
        <span className="tile-icon">
          <Route size={17} aria-hidden="true" />
        </span>
        <div>
          <p>Suggested next action</p>
          <strong>{decision?.nextAction ?? "Run the triage agent to generate route guidance."}</strong>
        </div>
      </div>

      <div className="reasoning-list">
        {(decision?.reasoning ?? fallbackReasoning(ticket)).map((step, index) => (
          <div className="reasoning-step" key={`${step.title}-${index}`}>
            <span className={`timeline-dot ${step.signal}`} />
            <div>
              <strong>{step.title}</strong>
              <p>{step.detail}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="action-row">
        <button className="primary-button" disabled={isWorking} onClick={onTriage} type="button">
          {isWorking ? <Loader2 className="spin" size={17} /> : <Sparkles size={17} />}
          Run triage
        </button>
        <button
          className="secondary-button"
          disabled={isWorking || !decision}
          onClick={onApprove}
          type="button"
        >
          <ShieldCheck size={17} />
          Approve routing
        </button>
      </div>
    </article>
  );
}

function ResponseDraft({ ticket }: { ticket: TicketRecord }) {
  return (
    <article className="draft-panel">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Customer communication</p>
          <h2>Suggested Response Draft</h2>
        </div>
        <FileText size={18} aria-hidden="true" />
      </div>
      <pre>{ticket.triage?.responseDraft ?? "Run triage to generate a customer-ready response draft."}</pre>
      <div className="draft-footer">
        <Badge tone="blue">Human review required</Badge>
        <button className="ghost-button" disabled={!ticket.triage} type="button">
          <Send size={16} />
          Stage response
        </button>
      </div>
    </article>
  );
}

function Timeline({ ticket }: { ticket: TicketRecord }) {
  const steps = [
    { label: "Intake", active: true, icon: <Inbox size={15} /> },
    { label: "Classify", active: Boolean(ticket.triage), icon: <Bot size={15} /> },
    { label: "Approve", active: ["Approved", "Routed"].includes(ticket.status), icon: <CheckCircle2 size={15} /> },
    { label: "Route", active: ticket.status === "Routed", icon: <Route size={15} /> }
  ];

  return (
    <article className="timeline-panel">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Workflow state</p>
          <h2>Triage Timeline</h2>
        </div>
      </div>
      <div className="timeline-track">
        {steps.map((step) => (
          <div className={`timeline-stage ${step.active ? "is-active" : ""}`} key={step.label}>
            <span>{step.icon}</span>
            <strong>{step.label}</strong>
          </div>
        ))}
      </div>
    </article>
  );
}

function AuditTrail({ events }: { events: AuditEvent[] }) {
  return (
    <article className="audit-log">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Decision history</p>
          <h2>Audit Trail</h2>
        </div>
        <ClipboardIcon />
      </div>
      <div className="audit-events">
        {events.map((event) => (
          <div className="audit-event" key={event.id}>
            <span className="audit-actor">{event.actor}</span>
            <strong>{event.action}</strong>
            <p>{event.details}</p>
            <time dateTime={event.timestamp}>{formatTime(event.timestamp)}</time>
          </div>
        ))}
      </div>
    </article>
  );
}

function ClipboardIcon() {
  return <FileText size={18} aria-hidden="true" />;
}

function DetailItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="detail-item">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function DecisionTile({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="decision-tile">
      <span className="tile-icon">{icon}</span>
      <div>
        <p>{label}</p>
        <strong>{value}</strong>
      </div>
    </div>
  );
}

function Badge({ children, tone }: { children: ReactNode; tone: string }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

function replaceTicket(tickets: TicketRecord[], updatedTicket: TicketRecord) {
  return tickets.map((ticket) => (ticket.id === updatedTicket.id ? updatedTicket : ticket));
}

function priorityTone(priority: Priority) {
  return {
    Critical: "red",
    High: "orange",
    Medium: "blue",
    Low: "green"
  }[priority];
}

function slaTone(slaRisk: SlaRisk) {
  return {
    Severe: "red",
    Elevated: "orange",
    Watch: "blue",
    Normal: "green"
  }[slaRisk];
}

function fallbackReasoning(ticket: TicketRecord) {
  return [
    {
      title: "Ticket ready for automation",
      detail: `${ticket.id} has enough service, customer, priority, and category context for mock AI triage.`,
      signal: "intake" as const
    },
    {
      title: "Approval gate pending",
      detail: "The workflow will generate a route and response draft, then pause for a human decision.",
      signal: "routing" as const
    }
  ];
}

function formatTime(value: string) {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit"
  }).format(new Date(value));
}
