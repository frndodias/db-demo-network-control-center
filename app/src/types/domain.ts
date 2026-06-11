export type Center = {
  id: string;
  name: string;
  lat: number;
  lng: number;
  type: "dc" | "air_hub" | "sort";
};

export type Lane = {
  id: string;
  origin: string;
  dest: string;
  mode: "air" | "ground";
  avgDailyVolume: number;
  onTimePct: number;
  delayMinutes: number;
  slaRiskPct: number;
};

export type Incident = {
  laneId: string;
  timestamp: string;
  type: 
    | "flight_delay" 
    | "highway_closure" 
    | "maintenance_check" 
    | "equipment_issue"
    | "highway_delay"
    | "vehicle_breakdown"
    | "traffic_congestion"
    | "weather"
    | "air_traffic_control"
    | "air_space_restriction"
    | "security_delay";
  ref: string;
  cause: string;
  impactMinutes?: number;
  impactThroughputPct?: number;
  confidence: number;
};

export type Shipment = {
  trackingId: string;
  customerId: string;
  priority: "LOW" | "MED" | "HIGH";
  laneId: string;
  promisedETA: string;
  currentETA: string;
};

export type RerouteSuggestion = {
  laneId: string;
  strategy: string;
  deltaETAminutes: number;
  addedCostUSD: number;
  capacityUsedPct: number;
  notes: string;
};

export type CustomerInteraction = {
  date: string;
  type: "email" | "call" | "meeting" | "chat";
  summary: string;
  sentiment?: "positive" | "neutral" | "concerned";
  tags?: string[];
};

export type Customer = {
  id: string;
  name: string;
  contact: string;
  tier: string;
  preferredCommunication?: "email" | "phone" | "both";
  recentInteractions?: CustomerInteraction[];
};

