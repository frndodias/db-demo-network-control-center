import type { Center, Lane, Incident, Shipment, RerouteSuggestion, Customer } from "../types/domain";

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

export async function getCenters(): Promise<Center[]> {
  await sleep(250);
  const response = await fetch("/mock/centers.json");
  return response.json();
}

export async function getLanes(): Promise<Lane[]> {
  await sleep(350);
  const response = await fetch("/mock/lanes.json");
  return response.json();
}

export async function getIncidents(laneId?: string): Promise<Incident[]> {
  await sleep(300);
  const response = await fetch("/mock/incidents.json");
  const all: Incident[] = await response.json();
  return laneId ? all.filter((i) => i.laneId === laneId) : all;
}

export async function getUrgentShipments(laneId: string): Promise<Shipment[]> {
  await sleep(300);
  const response = await fetch("/mock/shipments.json");
  const all: Shipment[] = await response.json();
  return all.filter((s) => s.laneId === laneId && s.priority === "HIGH");
}

export async function getRerouteSuggestions(laneId: string): Promise<RerouteSuggestion[]> {
  await sleep(400);
  const response = await fetch("/mock/reroute_solutions.json");
  const all: RerouteSuggestion[] = await response.json();
  return all.filter((r) => r.laneId === laneId);
}

export async function getCustomers(ids?: string[]): Promise<Customer[]> {
  await sleep(200);
  const response = await fetch("/mock/customers.json");
  const all: Customer[] = await response.json();
  return ids ? all.filter((c) => ids.includes(c.id)) : all;
}

export async function getAllShipments(): Promise<Shipment[]> {
  await sleep(200);
  const response = await fetch("/mock/shipments.json");
  return response.json();
}

