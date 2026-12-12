import { AlertTriangle, Download, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useTheme, type ThemeChoice } from "@/hooks/use-theme";
import { deleteAllChats, exportAllChats, useSettings, useUpdateSettings } from "@/lib/chat-data";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";

const THEMES: { id: ThemeChoice; label: string }[] = [
  { id: "dark", label: "Dark" },
  { id: "light", label: "Light" },
  { id: "system", label: "System" },
];

export function SettingsDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { user } = useAuth();
  const { theme, setTheme, compact, setCompact } = useTheme();
  const settingsQuery = useSettings(user?.id);
  const updateSettings = useUpdateSettings(user?.id);
  const settings = settingsQuery.data;

  const [instructions, setInstructions] = useState("");
  const [temperature, setTemperature] = useState(0.7);
  const [topP, setTopP] = useState(1);
  const [maxTokens, setMaxTokens] = useState(2048);

  useEffect(() => {
    if (!settings) return;
    setInstructions(settings.custom_instructions ?? "");
    setTemperature(Number(settings.temperature ?? 0.7));
    setTopP(Number(settings.top_p ?? 1));
    setMaxTokens(Number(settings.max_tokens ?? 2048));
  }, [settings]);

  const save = async (patch: Parameters<typeof updateSettings.mutateAsync>[0]) => {
    try {
      await updateSettings.mutateAsync(patch);
      toast.success("Settings saved");
    } catch {
      toast.error("Could not save settings");
    }
  };

  const downloadJson = (data: unknown, filename: string) => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="font-display">Settings</DialogTitle>
          <DialogDescription>Tune how Nexa looks and how replies are generated.</DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="general">
          <TabsList className="w-full justify-start">
            <TabsTrigger value="general">General</TabsTrigger>
            <TabsTrigger value="model">Model</TabsTrigger>
            <TabsTrigger value="data">Data</TabsTrigger>
          </TabsList>

          <TabsContent value="general" className="space-y-6 pt-5">
            <div className="space-y-3">
              <Label>Theme</Label>
              <div className="flex gap-2">
                {THEMES.map((option) => (
                  <Button
                    key={option.id}
                    type="button"
                    variant={theme === option.id ? "default" : "outline"}
                    size="sm"
                    onClick={() => setTheme(option.id)}
                  >
                    {option.label}
                  </Button>
                ))}
              </div>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-border bg-surface/40 p-3">
              <div>
                <p className="text-sm font-medium">Compact mode</p>
                <p className="text-xs text-muted-foreground">Tighter spacing and smaller type.</p>
              </div>
              <Switch checked={compact} onCheckedChange={setCompact} />
            </div>
            <div className="flex items-center justify-between rounded-lg border border-border bg-surface/40 p-3">
              <div>
                <p className="text-sm font-medium">Sound on completion</p>
                <p className="text-xs text-muted-foreground">Soft chime when a reply finishes.</p>
              </div>
              <Switch
                checked={Boolean(settings?.sound_effects)}
                onCheckedChange={(checked) => save({ sound_effects: checked })}
              />
            </div>
          </TabsContent>

          <TabsContent value="model" className="space-y-7 pt-5">
            <SliderRow
              label="Temperature"
              hint="Higher is more creative. Applies to Claude models."
              value={temperature}
              min={0}
              max={1}
              step={0.05}
              onChange={setTemperature}
              onCommit={(value) => save({ temperature: value })}
            />
            <SliderRow
              label="Top P"
              hint="Narrows or widens token choice."
              value={topP}
              min={0.1}
              max={1}
              step={0.05}
              onChange={setTopP}
              onCommit={(value) => save({ top_p: value })}
            />
            <SliderRow
              label="Max tokens"
              hint="Reply length ceiling."
              value={maxTokens}
              min={512}
              max={4096}
              step={128}
              format={(value) => String(Math.round(value))}
              onChange={setMaxTokens}
              onCommit={(value) => save({ max_tokens: Math.round(value) })}
            />
            <div className="space-y-2">
              <Label htmlFor="instructions">Custom instructions</Label>
              <Textarea
                id="instructions"
                rows={4}
                value={instructions}
                placeholder="Always answer in British English. Keep code TypeScript-first."
                onChange={(event) => setInstructions(event.target.value)}
              />
              <Button
                size="sm"
                onClick={() => save({ custom_instructions: instructions })}
                disabled={updateSettings.isPending}
              >
                Save instructions
              </Button>
            </div>
          </TabsContent>

          <TabsContent value="data" className="space-y-4 pt-5">
            <div className="flex items-center justify-between rounded-lg border border-border bg-surface/40 p-3">
              <div>
                <p className="text-sm font-medium">Export everything</p>
                <p className="text-xs text-muted-foreground">
                  All conversations and messages as one JSON file.
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={async () => {
                  const data = await exportAllChats();
                  downloadJson(data, "nexa-history.json");
                  toast.success("History exported");
                }}
              >
                <Download className="size-4" /> Export
              </Button>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-destructive/40 bg-destructive/10 p-3">
              <div>
                <p className="text-sm font-medium">Delete all conversations</p>
                <p className="text-xs text-muted-foreground">
                  Permanent. Your account and settings stay.
                </p>
              </div>
              <Button
                variant="destructive"
                size="sm"
                onClick={async () => {
                  if (!window.confirm("Delete every conversation? This cannot be undone.")) return;
                  await deleteAllChats();
                  toast.success("All conversations deleted");
                  onOpenChange(false);
                  window.location.assign("/");
                }}
              >
                <Trash2 className="size-4" /> Delete
              </Button>
            </div>
            <p className="flex items-start gap-2 text-xs text-muted-foreground">
              <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
              Replies are generated with built-in Lovable AI, so no personal API key is needed.
            </p>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}

function SliderRow({
  label,
  hint,
  value,
  min,
  max,
  step,
  format,
  onChange,
  onCommit,
}: {
  label: string;
  hint: string;
  value: number;
  min: number;
  max: number;
  step: number;
  format?: (value: number) => string;
  onChange: (value: number) => void;
  onCommit: (value: number) => void;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <Label>{label}</Label>
        <span className={cn("font-mono text-xs text-muted-foreground")}>
          {format ? format(value) : value.toFixed(2)}
        </span>
      </div>
      <Slider
        value={[value]}
        min={min}
        max={max}
        step={step}
        onValueChange={([next]) => onChange(next)}
        onValueCommit={([next]) => onCommit(next)}
      />
      <p className="text-xs text-muted-foreground">{hint}</p>
    </div>
  );
}
