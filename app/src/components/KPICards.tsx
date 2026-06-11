import { formatPercent } from "@/lib/format";
import type { Lane } from "@/types/domain";
import { TrendingUp, Package, AlertTriangle, Clock } from "lucide-react";

interface KPICardsProps {
  lanes: Lane[];
}

export default function KPICards({ lanes }: KPICardsProps) {
  const totalVolume = lanes.reduce((sum, lane) => sum + lane.avgDailyVolume, 0);
  const avgOnTime = lanes.reduce((sum, lane) => sum + lane.onTimePct, 0) / lanes.length;
  const atRiskCount = lanes.filter(lane => lane.slaRiskPct > 0.1).length;
  const avgDelay = lanes.reduce((sum, lane) => sum + lane.delayMinutes, 0) / lanes.length;

  return (
    <div className="grid grid-cols-2 gap-4 p-4">
      <div className="bg-card border rounded-lg p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-2xl font-bold">{(totalVolume / 1000).toFixed(1)}K</div>
            <div className="text-sm text-muted-foreground">Daily Volume</div>
          </div>
          <Package className="h-8 w-8 text-primary opacity-70" />
        </div>
      </div>

      <div className="bg-card border rounded-lg p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-2xl font-bold">{formatPercent(avgOnTime, 0)}</div>
            <div className="text-sm text-muted-foreground">On-Time Avg</div>
          </div>
          <TrendingUp className="h-8 w-8 text-green-500 opacity-70" />
        </div>
      </div>

      <div className="bg-card border rounded-lg p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-2xl font-bold text-orange-500">{atRiskCount}</div>
            <div className="text-sm text-muted-foreground">At-Risk Lanes</div>
          </div>
          <AlertTriangle className="h-8 w-8 text-orange-500 opacity-70" />
        </div>
      </div>

      <div className="bg-card border rounded-lg p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-2xl font-bold">{Math.round(avgDelay)}m</div>
            <div className="text-sm text-muted-foreground">Avg Delay</div>
          </div>
          <Clock className="h-8 w-8 text-blue-500 opacity-70" />
        </div>
      </div>
    </div>
  );
}

