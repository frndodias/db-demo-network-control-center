import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerFooter } from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { generateCustomerUpdateWithAI } from "@/lib/genai";
import { useEffect, useState } from "react";
import { Copy, Send, CheckCircle2, Loader2, Sparkles } from "lucide-react";

interface GenAIDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  payload: any | null;
}

export default function GenAIDrawer({ open, onOpenChange, payload }: GenAIDrawerProps) {
  const [copied, setCopied] = useState(false);
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [text, setText] = useState("");
  const [source, setSource] = useState<string>("");

  // Generate message when drawer opens or payload changes
  useEffect(() => {
    if (!open || !payload) {
      setText("");
      setSource("");
      return;
    }

    const generateMessage = async () => {
      setLoading(true);
      try {
        const { customerName, laneId, strategy, incidentSummary, customer, incident } = payload;
        const result = await generateCustomerUpdateWithAI({
          customerName: customerName || "Valued Customer",
          laneId,
          strategy,
          incidentSummary: incidentSummary || "operational disruption",
          customer,
          incident,
        });
        setText(result.message);
        setSource(result.source);
      } catch (error) {
        console.error("Error generating message:", error);
        setText("Error generating message. Please try again.");
        setSource("error");
      } finally {
        setLoading(false);
      }
    };

    generateMessage();
  }, [open, payload]);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSend = () => {
    // Demo only - no actual sending
    setSent(true);
    setTimeout(() => {
      onOpenChange(false);
      setSent(false);
    }, 1500);
  };

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="max-h-[85vh]">
        <div className="mx-auto w-full max-w-4xl">
          <DrawerHeader>
            <DrawerTitle>AI-Generated Customer Message</DrawerTitle>
          </DrawerHeader>

          <div className="p-4 pb-0">
            <div className="bg-muted/50 rounded-lg p-4 mb-2">
              {loading ? (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Generating personalized message with Databricks AI...
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
                    {source === "databricks" ? (
                      <>
                        <Sparkles className="h-4 w-4 text-primary" />
                        Generated using Databricks foundation model with network context and incident analysis
                      </>
                    ) : source === "fallback" ? (
                      <>
                        <div className="w-2 h-2 rounded-full bg-amber-500"></div>
                        Generated using fallback logic (Databricks model unavailable)
                      </>
                    ) : source === "fallback-local" ? (
                      <>
                        <div className="w-2 h-2 rounded-full bg-amber-500"></div>
                        Generated locally (Backend unavailable)
                      </>
                    ) : (
                      <>
                        <div className="w-2 h-2 rounded-full bg-primary animate-pulse"></div>
                        Generated using network context, incident analysis, and customer interaction history
                      </>
                    )}
                  </div>
                  {payload?.customer?.recentInteractions && payload.customer.recentInteractions.length > 0 && (
                    <div className="mt-2 flex items-center gap-2 text-xs text-green-600">
                      <CheckCircle2 className="h-3 w-3" />
                      Personalized using {payload.customer.recentInteractions.slice(0, 2).length} recent interaction(s)
                    </div>
                  )}
                </>
              )}
            </div>

            {loading ? (
              <div className="w-full h-80 border rounded-lg flex items-center justify-center bg-muted/20">
                <div className="flex flex-col items-center gap-3">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  <p className="text-sm text-muted-foreground">Analyzing incident and generating message...</p>
                </div>
              </div>
            ) : (
              <textarea
                className="w-full h-80 p-4 border rounded-lg font-mono text-sm bg-background resize-none focus:outline-none focus:ring-2 focus:ring-ring"
                value={text}
                readOnly
              />
            )}
          </div>

          <DrawerFooter>
            <div className="flex gap-3 w-full">
              <Button
                variant="outline"
                onClick={handleCopy}
                className="flex-1"
                disabled={loading || !text}
              >
                {copied ? (
                  <>
                    <CheckCircle2 className="mr-2 h-4 w-4" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="mr-2 h-4 w-4" />
                    Copy to Clipboard
                  </>
                )}
              </Button>
              <Button
                onClick={handleSend}
                disabled={sent || loading || !text}
                className="flex-1"
              >
                {sent ? (
                  <>
                    <CheckCircle2 className="mr-2 h-4 w-4" />
                    Sent!
                  </>
                ) : (
                  <>
                    <Send className="mr-2 h-4 w-4" />
                    Mark as Sent
                  </>
                )}
              </Button>
            </div>
          </DrawerFooter>
        </div>
      </DrawerContent>
    </Drawer>
  );
}

