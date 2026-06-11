import { ArcLayer, ScatterplotLayer } from "@deck.gl/layers";
import type { Center, Lane } from "../../types/domain";

export function hubsLayer(centers: Center[]) {
  return new ScatterplotLayer({
    id: "hubs",
    data: centers,
    getPosition: (d: Center) => [d.lng, d.lat],
    getRadius: () => 6500,
    radiusUnits: "meters",
    getFillColor: (d: Center) => {
      // Color by hub type
      if (d.type === "air_hub") return [147, 51, 234, 200]; // purple
      if (d.type === "dc") return [59, 130, 246, 200]; // blue
      return [16, 185, 129, 200]; // green
    },
    pickable: false,
    stroked: true,
    lineWidthMinPixels: 2,
    getLineColor: [255, 255, 255, 150],
  });
}

export function flowsLayer(lanes: Lane[], centersById: Record<string, Center>, selectedLaneId?: string | null) {
  return new ArcLayer({
    id: "flows",
    data: lanes,
    getSourcePosition: (d: Lane) => {
      const c = centersById[d.origin];
      return c ? [c.lng, c.lat] : [0, 0];
    },
    getTargetPosition: (d: Lane) => {
      const c = centersById[d.dest];
      return c ? [c.lng, c.lat] : [0, 0];
    },
    // Thicker for higher volume
    getWidth: (d: Lane) => {
      const base = Math.max(2, Math.min(12, d.avgDailyVolume / 400));
      return d.id === selectedLaneId ? base * 1.8 : base;
    },
    // Arc height varies by mode and volume
    // Air routes: higher arcs (0.3-0.6), Ground routes: flatter (0.1-0.25)
    getHeight: (d: Lane) => {
      const volumeFactor = Math.min(1, d.avgDailyVolume / 5000);
      if (d.mode === "air") {
        return 0.3 + (volumeFactor * 0.3); // Range: 0.3 to 0.6
      } else {
        return 0.1 + (volumeFactor * 0.15); // Range: 0.1 to 0.25
      }
    },
    // Tilt air routes slightly more for visual distinction
    getTilt: (d: Lane) => {
      return d.mode === "air" ? 15 : 5;
    },
    // Color encodes delay: green ok -> yellow -> red delayed
    getSourceColor: (d: Lane) => {
      if (d.id === selectedLaneId) return [255, 255, 255, 255];
      const delayRatio = Math.min(1, d.delayMinutes / 150);
      if (delayRatio < 0.3) return [34, 197, 94, 180]; // green
      if (delayRatio < 0.6) return [250, 204, 21, 200]; // yellow
      return [239, 68, 68, 220]; // red
    },
    getTargetColor: (d: Lane) => {
      if (d.id === selectedLaneId) return [255, 255, 255, 200];
      const delayRatio = Math.min(1, d.delayMinutes / 150);
      if (delayRatio < 0.3) return [34, 197, 94, 100];
      if (delayRatio < 0.6) return [250, 204, 21, 120];
      return [239, 68, 68, 140];
    },
    pickable: true,
    greatCircle: true,
  });
}

