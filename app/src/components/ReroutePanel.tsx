import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import { getRerouteSuggestions, getUrgentShipments } from "@/lib/mockApi";
import { formatCurrency, formatDuration } from "@/lib/format";
import type { RerouteSuggestion, Shipment } from "@/types/domain";
import { ArrowRight, CheckCircle2, DollarSign, Clock, Package } from "lucide-react";

interface ReroutePanelProps {
  laneId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onGenerateMessage: (data: { laneId: string; strategy: RerouteSuggestion; shipments: Shipment[] }) => void;
}

export default function ReroutePanel({ laneId, open, onOpenChange, onGenerateMessage }: ReroutePanelProps) {
  const [suggestions, setSuggestions] = useState<RerouteSuggestion[]>([]);
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open || !laneId) return;
    
    setLoading(true);
    Promise.all([
      getRerouteSuggestions(laneId),
      getUrgentShipments(laneId)
    ]).then(([sugs, ships]) => {
      setSuggestions(sugs);
      setShipments(ships);
      setLoading(false);
    });
  }, [laneId, open]);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-[520px] overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Reroute Urgent Packages</SheetTitle>
          <SheetDescription>
            Lane: {laneId}
          </SheetDescription>
        </SheetHeader>

        <div className="mt-6 space-y-4">
          {/* Affected Shipments */}
          <div className="bg-muted/50 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <Package className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium">Affected Shipments</span>
            </div>
            <div className="text-2xl font-bold">{shipments.length}</div>
            <div className="text-xs text-muted-foreground">High priority packages</div>
          </div>

          {/* Reroute Options */}
          {loading ? (
            <div className="text-center py-8 text-muted-foreground">Loading options...</div>
          ) : suggestions.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">No reroute options available</div>
          ) : (
            <div className="space-y-3">
              <div className="font-medium text-sm">Available Reroute Options</div>
              {suggestions.map((suggestion, idx) => (
                <div key={idx} className="border rounded-lg p-4 space-y-3 hover:border-primary transition-colors">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="font-semibold">{suggestion.strategy}</div>
                      <div className="text-xs text-muted-foreground mt-1">
                        Capacity: {suggestion.capacityUsedPct}% utilized
                      </div>
                    </div>
                    {suggestion.deltaETAminutes < 0 && (
                      <div className="flex items-center gap-1 text-green-600 text-sm">
                        <CheckCircle2 className="h-4 w-4" />
                        Faster
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <div className="text-xs text-muted-foreground">ETA Change</div>
                        <div className={`text-sm font-medium ${
                          suggestion.deltaETAminutes < 0 ? 'text-green-600' : 'text-orange-600'
                        }`}>
                          {suggestion.deltaETAminutes > 0 ? '+' : ''}
                          {formatDuration(Math.abs(suggestion.deltaETAminutes))}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <DollarSign className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <div className="text-xs text-muted-foreground">Added Cost</div>
                        <div className="text-sm font-medium">{formatCurrency(suggestion.addedCostUSD)}</div>
                      </div>
                    </div>
                  </div>

                  <div className="text-xs text-muted-foreground bg-muted/50 rounded p-2">
                    {suggestion.notes}
                  </div>

                  <Button
                    className="w-full"
                    onClick={() => {
                      onGenerateMessage({ laneId, strategy: suggestion, shipments });
                    }}
                  >
                    Choose this reroute
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

