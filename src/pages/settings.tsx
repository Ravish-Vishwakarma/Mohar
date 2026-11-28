import { useState } from "react";
import { open, save } from "@tauri-apps/plugin-dialog";
import { openUrl } from "@tauri-apps/plugin-opener";
import { invoke } from "@tauri-apps/api/core";
import { ArrowDownToLine, ArrowUpFromLine, Coffee, Info, LoaderCircle, Plus, X } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCurrency, type Currency } from "@/components/currency-provider";
import type { Transaction } from "@/types";

interface SettingsProps {
  categories: string[];
  transactions: Transaction[];
  onAddCategory: (name: string) => void;
  onDeleteCategory: (name: string) => void;
  onImportComplete: () => Promise<void>;
}

export function Settings({
  categories,
  transactions,
  onAddCategory,
  onDeleteCategory,
  onImportComplete,
}: SettingsProps) {
  const [newCategoryName, setNewCategoryName] = useState("");
  const [busyAction, setBusyAction] = useState<"import" | "backup" | "csv" | null>(null);
  const { currency, setCurrency } = useCurrency();
  const { toast } = useToast();

  const handleAdd = () => {
    const name = newCategoryName.trim();
    if (!name) return;
    onAddCategory(name);
    setNewCategoryName("");
  };

  const handleImport = async () => {
    setBusyAction("import");
    try {
      const path = await open({
        multiple: false,
        directory: false,
        filters: [{ name: "Mohar backup", extensions: ["json"] }],
      });
      if (!path || Array.isArray(path)) return;
      await invoke("import_backup", { path });
      await onImportComplete();
      toast({
        title: "Backup restored",
        description: "Your transactions and categories have been replaced with the selected backup.",
      });
    } catch (error) {
      console.error("Failed to import backup:", error);
      toast({
        title: "Import failed",
        description: String(error),
        variant: "destructive",
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleExport = async (format: "backup" | "csv") => {
    const isBackup = format === "backup";
    setBusyAction(format);
    try {
      const path = await save({
        filters: [{
          name: isBackup ? "Mohar backup" : "CSV spreadsheet",
          extensions: [isBackup ? "json" : "csv"],
        }],
      });
      if (!path) return;
      await invoke(isBackup ? "export_backup" : "export_csv", { path });
      toast({
        title: isBackup ? "Backup exported" : "CSV exported",
        description: `Saved to ${path}`,
      });
    } catch (error) {
      console.error("Failed to export data:", error);
      toast({
        title: "Export failed",
        description: String(error),
        variant: "destructive",
      });
    } finally {
      setBusyAction(null);
    }
  };

  const isBusy = busyAction !== null;

  const handleOpenExternal = async (url: string) => {
    try {
      await openUrl(url);
    } catch (error) {
      console.error("Failed to open external link:", error);
      toast({
        title: "Unable to open link",
        description: String(error),
        variant: "destructive",
      });
    }
  };

  return (
    <div className="space-y-8">
      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="settings-card">
          <CardHeader>
            <CardTitle>Display currency</CardTitle>
            <CardDescription>Choose how amounts appear across summaries and charts.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-medium">{currency}</p>
              <p className="text-sm text-muted-foreground">Formatting updates immediately.</p>
            </div>
            <Select value={currency} onValueChange={(value) => setCurrency(value as Currency)}>
              <SelectTrigger id="currency" className="w-full sm:w-56">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="USD">USD - US Dollar ($)</SelectItem>
                <SelectItem value="EUR">EUR - Euro (€)</SelectItem>
                <SelectItem value="GBP">GBP - British Pound (£)</SelectItem>
                <SelectItem value="INR">INR - Indian Rupee (₹)</SelectItem>
                <SelectItem value="AUD">AUD - Australian Dollar (A$)</SelectItem>
                <SelectItem value="CAD">CAD - Canadian Dollar (C$)</SelectItem>
                <SelectItem value="JPY">JPY - Japanese Yen (¥)</SelectItem>
                <SelectItem value="CHF">CHF - Swiss Franc</SelectItem>
              </SelectContent>
            </Select>
          </CardContent>
        </Card>

        <Card className="settings-card">
          <CardHeader>
            <CardTitle>Import & export</CardTitle>
            <CardDescription>Choose a location whenever you import or save a file.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-start gap-3 rounded-lg border bg-muted/30 p-3">
              <ArrowUpFromLine className="mt-0.5 size-4 shrink-0 text-primary" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">Restore a backup</p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">Import a Mohar JSON backup. This replaces current transactions and categories.</p>
              </div>
              <Button variant="outline" size="sm" onClick={handleImport} disabled={isBusy}>
                {busyAction === "import" ? <LoaderCircle className="size-4 animate-spin" /> : "Import"}
              </Button>
            </div>
            <div className="flex items-start gap-3 rounded-lg border bg-muted/30 p-3">
              <ArrowDownToLine className="mt-0.5 size-4 shrink-0 text-primary" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">Save a full backup</p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">Keep your categories and transactions in a restorable JSON file.</p>
              </div>
              <Button size="sm" onClick={() => handleExport("backup")} disabled={isBusy}>
                {busyAction === "backup" ? <LoaderCircle className="size-4 animate-spin" /> : "Backup"}
              </Button>
            </div>
            <div className="flex items-start gap-3 rounded-lg border bg-muted/30 p-3">
              <ArrowDownToLine className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">Export transactions</p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{transactions.length} transactions as a spreadsheet-friendly CSV file.</p>
              </div>
              <Button variant="outline" size="sm" onClick={() => handleExport("csv")} disabled={isBusy}>
                {busyAction === "csv" ? <LoaderCircle className="size-4 animate-spin" /> : "Export CSV"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="settings-card">
        <CardHeader>
          <CardTitle>Categories</CardTitle>
          <CardDescription>Organize your income and expenses with categories that work for you.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="mb-5 flex gap-2">
            <Input
              aria-label="New category name"
              placeholder="Add a category..."
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleAdd();
              }}
              className="max-w-sm"
            />
            <Button onClick={handleAdd} disabled={!newCategoryName.trim()}>
              <Plus className="size-4" /> Add category
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            {categories.map((category) => (
              <Badge key={category} variant="secondary" className="h-8 gap-2 px-3 text-sm">
                {category}
                <button
                  type="button"
                  aria-label={`Remove ${category} category`}
                  className="rounded-full p-0.5 hover:text-destructive"
                  onClick={() => onDeleteCategory(category)}
                >
                  <X className="size-3" />
                </button>
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-col items-center gap-4 border-t pt-6">
        <p className="text-sm text-muted-foreground">Made with <span className="text-rose-500">♥</span> by Ravish Vishwakarma</p>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="gap-2"
            onClick={() => handleOpenExternal("https://ravishvish.gumroad.com/coffee")}
          >
            <Coffee className="size-4" /> Buy me a coffee
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="gap-2"
            onClick={() => handleOpenExternal("https://ravish-vishwakarma.github.io/Ravish-Vishwakarma/")}
          >
            <Info className="size-4" /> More info
          </Button>
        </div>
      </div>
    </div>
  );
}
