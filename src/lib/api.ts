import type { AnalyticsSummary, TicketRecord } from "../../shared/types";

const jsonHeaders = {
  "Content-Type": "application/json"
};

const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/$/, "");

export async function fetchTickets(): Promise<TicketRecord[]> {
  const response = await fetch(apiUrl("/api/tickets"));
  return parseResponse<TicketRecord[]>(response);
}

export async function fetchAnalytics(): Promise<AnalyticsSummary> {
  const response = await fetch(apiUrl("/api/analytics"));
  return parseResponse<AnalyticsSummary>(response);
}

export async function runTriage(ticketId: string): Promise<TicketRecord> {
  const response = await fetch(apiUrl(`/api/tickets/${ticketId}/triage`), {
    method: "POST",
    headers: jsonHeaders
  });
  return parseResponse<TicketRecord>(response);
}

export async function approveRouting(ticketId: string): Promise<TicketRecord> {
  const response = await fetch(apiUrl(`/api/tickets/${ticketId}/approve`), {
    method: "POST",
    headers: jsonHeaders,
    body: JSON.stringify({ routeNow: true })
  });
  return parseResponse<TicketRecord>(response);
}

function apiUrl(path: string): string {
  return `${apiBaseUrl}${path}`;
}

async function parseResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const body = await response.text();
    throw new Error(body || `Request failed with status ${response.status}`);
  }

  return response.json() as Promise<T>;
}
