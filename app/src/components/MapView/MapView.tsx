import { Map } from "react-map-gl/maplibre";
import DeckGL from "@deck.gl/react";
import { useMemo } from "react";
import { hubsLayer, flowsLayer } from "./layers";
import type { Center, Lane } from "../../types/domain";
import "maplibre-gl/dist/maplibre-gl.css";

interface MapViewProps {
  centers: Center[];
  lanes: Lane[];
  selectedLaneId?: string | null;
  onLaneClick?: (laneId: string) => void;
}

export default function MapView({ centers, lanes, selectedLaneId, onLaneClick }: MapViewProps) {
  const centersById = useMemo(
    () => Object.fromEntries(centers.map((c) => [c.id, c])),
    [centers]
  );

  const layers = useMemo(
    () => [
      flowsLayer(lanes, centersById, selectedLaneId),
      hubsLayer(centers),
    ],
    [lanes, centersById, selectedLaneId]
  );

  return (
    <div className="h-full w-full relative">
      <DeckGL
        layers={layers}
        initialViewState={{
          longitude: -88,
          latitude: 38.5,
          zoom: 4.2,
          bearing: 0,
          pitch: 30,
        }}
        controller={true}
        getTooltip={({ object }) => {
          if (!object) return null;
          if (object.id) {
            // Lane tooltip only
            const modeIcon = object.mode === 'air' ? '✈️' : '🚚';
            return {
              html: `<div class="deck-tooltip">
                <div style="font-weight: 600; margin-bottom: 4px;">${modeIcon} ${object.id}</div>
                <div style="font-size: 11px; opacity: 0.8; text-transform: capitalize;">${object.mode} Route</div>
                <div style="margin-top: 4px;">Volume: ${object.avgDailyVolume.toLocaleString()} pkgs/day</div>
                <div>On-time: ${(object.onTimePct * 100).toFixed(1)}%</div>
                <div>Avg delay: ${object.delayMinutes}m</div>
              </div>`,
              style: {
                backgroundColor: 'transparent',
                padding: '0',
              }
            };
          }
          return null;
        }}
        onClick={({ object }) => {
          if (object?.origin && onLaneClick) {
            onLaneClick(object.id);
          }
        }}
      >
        <Map
          reuseMaps
          mapStyle="https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json"
        />
      </DeckGL>
    </div>
  );
}

