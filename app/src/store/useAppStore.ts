import { create } from "zustand";
import type { Lane, Incident, Shipment, RerouteSuggestion } from "../types/domain";

interface AppState {
  selectedLaneId: string | null;
  selectedLane: Lane | null;
  incidents: Incident[];
  urgentShipments: Shipment[];
  rerouteSuggestions: RerouteSuggestion[];
  openReroute: boolean;
  openGenAI: boolean;
  genPayload: any | null;
  selectedCustomerId: string | null;
  
  setSelectedLane: (laneId: string | null, lane: Lane | null) => void;
  setIncidents: (incidents: Incident[]) => void;
  setUrgentShipments: (shipments: Shipment[]) => void;
  setRerouteSuggestions: (suggestions: RerouteSuggestion[]) => void;
  setOpenReroute: (open: boolean) => void;
  setOpenGenAI: (open: boolean) => void;
  setGenPayload: (payload: any | null) => void;
  setSelectedCustomerId: (customerId: string | null) => void;
}

export const useAppStore = create<AppState>((set) => ({
  selectedLaneId: null,
  selectedLane: null,
  incidents: [],
  urgentShipments: [],
  rerouteSuggestions: [],
  openReroute: false,
  openGenAI: false,
  genPayload: null,
  selectedCustomerId: null,
  
  setSelectedLane: (laneId, lane) => set({ selectedLaneId: laneId, selectedLane: lane }),
  setIncidents: (incidents) => set({ incidents }),
  setUrgentShipments: (urgentShipments) => set({ urgentShipments }),
  setRerouteSuggestions: (rerouteSuggestions) => set({ rerouteSuggestions }),
  setOpenReroute: (openReroute) => set({ openReroute }),
  setOpenGenAI: (openGenAI) => set({ openGenAI }),
  setGenPayload: (genPayload) => set({ genPayload }),
  setSelectedCustomerId: (selectedCustomerId) => set({ selectedCustomerId }),
}));

