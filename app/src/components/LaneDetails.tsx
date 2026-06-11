import { formatPercent, formatDuration } from "@/lib/format";
import type { Lane, Incident } from "@/types/domain";
import { AlertCircle, TrendingDown, TrendingUp, Brain } from "lucide-react";
import IncidentTimeline from "./IncidentTimeline";
import RootCauseAnalysis from "./RootCauseAnalysis";
import { Button } from "@/components/ui/button";
import { useState, useEffect } from "react";

interface LaneDetailsProps {
  lane: Lane;
  incidents: Incident[];
}

export default function LaneDetails({ lane, incidents }: LaneDetailsProps) {
  const [triggerAnalysis, setTriggerAnalysis] = useState(false);

  // Reset analysis trigger when lane changes or incidents become empty
  useEffect(() => {
    setTriggerAnalysis(false);
  }, [lane.id, incidents.length]);

  // Determine performance trend based on delay
  const isGoodPerformance = lane.delayMinutes < 45;
  const TrendIcon = isGoodPerformance ? TrendingUp : TrendingDown;
  const trendColor = isGoodPerformance ? "text-green-500" : "text-red-500";

  return (
    <div className="space-y-4">
      {/* Lane Summary */}
      <div className="bg-card border rounded-lg p-4 shadow-sm">
        <div className="flex items-start justify-between mb-3">
          <div>
            <h3 className="text-lg font-semibold">{lane.id}</h3>
            <div className="text-sm text-muted-foreground capitalize">
              {lane.mode} • {lane.origin} → {lane.dest}
            </div>
          </div>
          {lane.slaRiskPct > 0.1 && (
            <div className="flex items-center gap-1 text-orange-500 text-sm">
              <AlertCircle className="h-4 w-4" />
              At Risk
            </div>
          )}
        </div>
        
        <div className="grid grid-cols-2 gap-3">
          <div>
            <div className="text-xs text-muted-foreground">Daily Volume</div>
            <div className="text-lg font-medium">{lane.avgDailyVolume.toLocaleString()}</div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">On-Time Rate</div>
            <div className="text-lg font-medium">{formatPercent(lane.onTimePct, 1)}</div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">Avg Delay</div>
            <div className="text-lg font-medium text-orange-500">{formatDuration(lane.delayMinutes)}</div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">SLA Risk</div>
            <div className="text-lg font-medium text-red-500">{formatPercent(lane.slaRiskPct, 1)}</div>
          </div>
        </div>
      </div>

      {/* Trend Chart Placeholder */}
      <div className="bg-card border rounded-lg p-4 shadow-sm">
        <div className="flex items-center gap-2 mb-3">
          <TrendIcon className={`h-5 w-5 ${trendColor}`} />
          <h4 className="font-medium">Performance Trend (24h)</h4>
        </div>
        <div className="h-24 flex items-end justify-around gap-1">
          {[92, 88, 85, 78, 82, 79, 81, 87].map((val, i) => (
            <div
              key={i}
              className="flex-1 bg-gradient-to-t from-primary/70 to-primary/30 rounded-t"
              style={{ height: `${val}%` }}
            />
          ))}
        </div>
        <div className="flex justify-between text-xs text-muted-foreground mt-2">
          <span>6h ago</span>
          <span>Now</span>
        </div>
      </div>

      {/* Incidents */}
      {incidents.length > 0 && (
        <div className="bg-card border rounded-lg p-4 shadow-sm">
          <h4 className="font-medium mb-3">Active Incidents</h4>
          <IncidentTimeline incidents={incidents} />
        </div>
      )}

      {/* AI Analysis Button */}
      {incidents.length > 0 && !triggerAnalysis && (
        <Button
          onClick={() => setTriggerAnalysis(true)}
          className="w-full"
          variant="outline"
          size="lg"
        >
          <Brain className="mr-2 h-5 w-5" />
          Run AirOps AI Root Cause Analysis
        </Button>
      )}

      {/* AI Root Cause Analysis */}
      {incidents.length > 0 && (
        <RootCauseAnalysis 
          key={lane.id}
          incidents={incidents} 
          triggerAnalysis={triggerAnalysis}
          laneId={lane.id}
        />
      )}
    </div>
  );
}

