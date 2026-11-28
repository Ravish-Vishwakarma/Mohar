import { ArrowDownLeft, ArrowUpRight, ChevronLeft, ChevronRight, Pencil, Plus, Trash2, Wallet } from "lucide-react";
import { format } from "date-fns";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { Transaction } from "@/types";
import { useCurrency } from "@/components/currency-provider";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

const PAGE_SIZE = 50;

interface DashboardProps {
  transactions: Transaction[];
  onEdit: (t: Transaction) => void;
  onDelete: (id: number) => void;
  onAddClick: () => void;
  isAnyFilterActive: boolean;
}

export function Dashboard({
  transactions,
  onEdit,
  onDelete,
  onAddClick,
  isAnyFilterActive,
}: DashboardProps) {
  const { formatCurrency } = useCurrency();
  const [currentPage, setCurrentPage] = useState(1);
  const pageCount = Math.max(1, Math.ceil(transactions.length / PAGE_SIZE));
  const pageStart = (currentPage - 1) * PAGE_SIZE;
  const pageTransactions = transactions.slice(pageStart, pageStart + PAGE_SIZE);

  useEffect(() => {
    setCurrentPage(1);
  }, [transactions]);

  const totals = transactions.reduce(
    (acc, t) => {
      if (t.type === "income") acc.income += t.amount;
      else acc.expenses += t.amount;
      return acc;
    },
    { income: 0, expenses: 0 }
  );

  const balance = totals.income - totals.expenses;

  return (
    <>
      <div className="mb-8 grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card className="metric-card">
          <CardHeader className="gap-2 py-5">
            <div className="space-y-2">
              <CardDescription>Total income</CardDescription>
              <div className="flex items-center gap-2.5">
                <span aria-hidden="true" className="rounded-lg bg-emerald-500/10 p-2 text-emerald-500">
                  <ArrowDownLeft className="size-4" />
                </span>
                <CardTitle className="text-2xl font-semibold tracking-tight text-emerald-500">
                  {formatCurrency(totals.income)}
                </CardTitle>
              </div>
            </div>
          </CardHeader>
        </Card>
        <Card className="metric-card">
          <CardHeader className="gap-2 py-5">
            <div className="space-y-2">
              <CardDescription>Total expenses</CardDescription>
              <div className="flex items-center gap-2.5">
                <span aria-hidden="true" className="rounded-lg bg-rose-500/10 p-2 text-rose-500">
                  <ArrowUpRight className="size-4" />
                </span>
                <CardTitle className="text-2xl font-semibold tracking-tight text-rose-500">
                  {formatCurrency(totals.expenses)}
                </CardTitle>
              </div>
            </div>
          </CardHeader>
        </Card>
        <Card className="metric-card">
          <CardHeader className="gap-2 py-5">
            <div className="space-y-2">
              <CardDescription>Net balance</CardDescription>
              <div className="flex items-center gap-2.5">
                <span aria-hidden="true" className="rounded-lg bg-primary/10 p-2 text-primary">
                  <Wallet className="size-4" />
                </span>
                <CardTitle className={cn("text-2xl font-semibold tracking-tight", balance >= 0 ? "text-foreground" : "text-rose-500")}>
                  {formatCurrency(balance)}
                </CardTitle>
              </div>
            </div>
          </CardHeader>
        </Card>
      </div>

      <div className="mb-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <div>
            <h2 className="text-lg font-semibold tracking-tight">Transactions</h2>
            <p className="text-sm text-muted-foreground">{transactions.length} records</p>
          </div>
          {isAnyFilterActive && (
            <Badge variant="outline" className="text-[10px] h-5">
              Filtered
            </Badge>
          )}
        </div>
        <Button className="gap-2" onClick={onAddClick}>
          <Plus className="w-4 h-4" /> Add Transaction
        </Button>
      </div>


      <div className="overflow-hidden rounded-xl border bg-card">
      <Table className="[&_table]:border-0">
        <TableHeader>
          <TableRow>
            <TableHead className="w-12">Sr. No.</TableHead>
            <TableHead>Title</TableHead>
            <TableHead>Category</TableHead>
            <TableHead>Date</TableHead>
            <TableHead className="text-right">Amount</TableHead>
            <TableHead className="w-25"></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {transactions.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={6}
                className="text-center py-8 text-muted-foreground"
              >
                {isAnyFilterActive
                  ? "No transactions match your filters."
                  : "No transactions found."}
              </TableCell>
            </TableRow>
          ) : (
            pageTransactions.map((t, index) => (
              <TableRow key={t.id}>
                <TableCell className="text-muted-foreground text-sm py-3">
                  {pageStart + index + 1}
                </TableCell>
                <TableCell className="font-medium py-3">{t.title}</TableCell>
                <TableCell className="py-3">
                  <Badge variant="secondary">{t.category}</Badge>
                </TableCell>
                <TableCell className="text-nowrap py-3">
                  {format(new Date(t.date), "MMM d, yyyy")}
                </TableCell>
                <TableCell
                  className={cn(
                    "text-right font-bold py-3",
                    t.type === "income" ? "text-green-600" : "text-red-600"
                  )}
                >
                  {t.type === "income" ? "+" : "-"}{formatCurrency(t.amount)}
                </TableCell>
                <TableCell className="py-3">
                  <div className="flex justify-end gap-2">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => onEdit(t)}
                    >
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => onDelete(t.id)}
                      className="text-destructive hover:text-destructive"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
      </div>
      {transactions.length > PAGE_SIZE && (
        <div className="flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">
            Showing {pageStart + 1}–{Math.min(pageStart + PAGE_SIZE, transactions.length)} of {transactions.length} transactions
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              aria-label="Previous page"
              onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
              disabled={currentPage === 1}
            >
              <ChevronLeft className="size-4" /> Previous
            </Button>
            <span className="min-w-16 text-center text-sm text-muted-foreground">
              {currentPage} / {pageCount}
            </span>
            <Button
              variant="outline"
              size="sm"
              aria-label="Next page"
              onClick={() => setCurrentPage((page) => Math.min(pageCount, page + 1))}
              disabled={currentPage === pageCount}
            >
              Next <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>
      )}
    </>
  );
}
