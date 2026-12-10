"use client";

import { useState, useTransition } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { monthlyAmount, suggestedSpendCategories, type BillingPeriod, type Expense, type ExpenseInput, type Product, type SpendTrendPoint } from "@/lib/domain";
import type { Spend } from "@/lib/domain/views";
import { Button, Field, Input, PageHeading, Select, WorkspaceSection } from "@/components/ui";
import { EditorDialog } from "@/components/layout/editor-dialog";
import { currency, cn } from "@/lib/utils";
import { createExpenseAction, deleteExpenseAction, updateExpenseAction } from "@/app/money/actions";

type Modal = { mode: "closed" } | { mode: "new" } | { mode: "edit"; expense: Expense };

export function MoneyView({ spend, spendTotal, expenses, spendTrend, products }: {
  spend: Spend["categories"];
  spendTotal: number;
  expenses: Expense[];
  spendTrend: SpendTrendPoint[];
  products: Product[];
}) {
  const [modal, setModal] = useState<Modal>({ mode: "closed" });
  const [error, setError] = useState<string | null>(null);
  const [productFilter, setProductFilter] = useState("all");
  const [pending, startTransition] = useTransition();

  const productsById = new Map(products.map((product) => [product.id, product.name]));
  const totals = new Map<string, number>();
  for (const expense of expenses) {
    const id = expense.productId ?? "";
    totals.set(id, (totals.get(id) ?? 0) + monthlyAmount(expense));
  }
  const productTotals = [...totals.entries()].filter(([, amount]) => amount > 0).sort((a, b) => b[1] - a[1]);
  const filtered = expenses.filter((expense) => productFilter === "all" || (expense.productId ?? "") === productFilter);
  const subtotal = productFilter === "all" ? spendTotal : totals.get(productFilter) ?? 0;
  const previous = spendTrend.at(-2)?.amount;
  const change = previous === undefined ? undefined : spendTotal - previous;

  function openModal(next: Modal) {
    setError(null);
    setModal(next);
  }

  function submit(input: ExpenseInput) {
    setError(null);
    const editing = modal.mode === "edit" ? modal.expense : null;
    startTransition(async () => {
      const result = editing ? await updateExpenseAction(editing.id, input) : await createExpenseAction(input);
      if (!result.ok) return setError(result.error);
      openModal({ mode: "closed" });
    });
  }

  function remove(expense: Expense) {
    if (!confirm(`Delete “${expense.service}”?`)) return;
    setError(null);
    startTransition(async () => {
      const result = await deleteExpenseAction(expense.id);
      if (!result.ok) setError(result.error);
    });
  }

  return (
    <>
      <PageHeading title="Money" subtitle="Track recurring product costs and monthly spending." />
      <div className="app-workspace workspace-layout">
        <div className="workspace-main">
          <div className="workspace-toolbar justify-between">
            <Select aria-label="Filter expenses by product" value={productFilter} onChange={(event) => setProductFilter(event.target.value)} className="w-auto max-w-full bg-bg-elevated">
              <option value="all">All expenses</option>
              <option value="">Studio-wide</option>
              {products.map((product) => <option key={product.id} value={product.id}>{product.name}</option>)}
            </Select>
            <Button variant="primary" onClick={() => openModal({ mode: "new" })}><Plus size={16} /> Add expense</Button>
          </div>
          {error && modal.mode === "closed" && <p role="alert" className="px-5 py-3 text-sm text-danger">{error}</p>}
          <WorkspaceSection title="Expense ledger" action={<span className="text-xs tabular-nums text-muted" aria-live="polite">{filtered.length} {filtered.length === 1 ? "expense" : "expenses"}</span>}>
            {filtered.length === 0 ? (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line py-5">
                <p className="text-sm text-muted">{productFilter === "all" ? "No expenses recorded yet." : "No expenses for this selection."}</p>
                {productFilter !== "all" && <Button variant="link" onClick={() => setProductFilter("all")}>Show all</Button>}
              </div>
            ) : (
              <table className="w-full table-fixed text-left text-sm">
                <thead>
                  <tr className="border-b border-line text-xs text-muted">
                    <th scope="col" className="py-2 pr-2 font-medium">Service</th>
                    <th scope="col" className="hidden w-[22%] px-2 font-medium sm:table-cell">Product</th>
                    <th scope="col" className="hidden w-[16%] px-2 font-medium lg:table-cell">Category</th>
                    <th scope="col" className="w-[5.4rem] px-2 text-right font-medium sm:w-28">Billed</th>
                    <th scope="col" className="w-16 text-right"><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {filtered.map((expense) => {
                    const productName = expense.productId ? productsById.get(expense.productId) ?? "Unlisted product" : "Studio-wide";
                    return (
                      <tr key={expense.id}>
                        <th scope="row" className="py-3 pr-2 text-left font-medium">
                          {expense.service}
                          <span className="mt-1 block text-xs font-normal text-muted sm:hidden">{productName}</span>
                          <span className="mt-1 block text-xs font-normal text-muted lg:hidden">{expense.category}</span>
                        </th>
                        <td className="hidden px-2 py-3 text-muted sm:table-cell">{productName}</td>
                        <td className="hidden px-2 py-3 text-muted lg:table-cell">{expense.category}</td>
                        <td className="px-2 py-3 text-right tabular-nums">{currency(expense.amount)} <span className="text-xs text-muted">/{expense.billingPeriod === "yearly" ? "yr" : "mo"}</span></td>
                        <td className="py-3">
                          <div className="flex justify-end">
                            <Button variant="ghost" className="h-8 w-8 p-0 hover:bg-surface-2" title="Edit expense" aria-label={`Edit ${expense.service}`} disabled={pending} onClick={() => openModal({ mode: "edit", expense })}><Pencil size={14} /></Button>
                            <Button variant="ghost" className="h-8 w-8 p-0 hover:bg-surface-2 hover:text-danger" title="Delete expense" aria-label={`Delete ${expense.service}`} disabled={pending} onClick={() => remove(expense)}><Trash2 size={14} /></Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot className="border-t border-line">
                  <tr>
                    <th scope="row" className="py-2 pr-2 text-left text-xs font-medium text-muted">Monthly equivalent</th>
                    <td className="hidden sm:table-cell" />
                    <td className="hidden lg:table-cell" />
                    <td className="px-2 text-right font-semibold tabular-nums">{currency(subtotal)}</td>
                    <td />
                  </tr>
                </tfoot>
              </table>
            )}
          </WorkspaceSection>
          <WorkspaceSection title="Spending trend">
            {spendTrend.length < 2 ? <p className="text-sm text-muted">A trend will appear once two months of spending are available.</p> : <SpendTrend points={spendTrend} />}
          </WorkspaceSection>
        </div>
        <aside className="workspace-aside" aria-label="Spending breakdown">
          <WorkspaceSection title="Monthly total">
            <p className="text-2xl font-semibold tabular-nums">{currency(spendTotal)}</p>
            {change !== undefined && <p className="mt-1 text-xs text-muted">{Math.abs(change) < 0.005 ? "No change from last month" : `${currency(Math.abs(change))} ${change > 0 ? "more" : "less"} than last month`}</p>}
            <p className="mt-2 text-xs text-muted">Annual bills are divided by 12.</p>
          </WorkspaceSection>
          <WorkspaceSection title="By category">
            {spend.length === 0 ? <p className="text-sm text-muted">No category totals yet.</p> : (
              <SpendRows items={spend.map((category) => ({ id: category.label, label: category.label, amount: category.amount }))} />
            )}
          </WorkspaceSection>
          <WorkspaceSection title="By product">
            {productTotals.length === 0 ? <p className="text-sm text-muted">No product totals yet.</p> : (
              <SpendRows items={productTotals.map(([id, amount]) => ({ id, label: id ? productsById.get(id) ?? "Unlisted product" : "Studio-wide", amount }))} />
            )}
          </WorkspaceSection>
        </aside>
      </div>
      {modal.mode !== "closed" && (
        <ExpenseForm key={modal.mode === "edit" ? modal.expense.id : modal.mode}
          initial={modal.mode === "edit" ? modal.expense : undefined}
          products={products} pending={pending} error={error} onSubmit={submit} onClose={() => openModal({ mode: "closed" })}
        />
      )}
    </>
  );
}

function SpendRows({ items }: { items: { id: string; label: string; amount: number }[] }) {
  return (
    <dl className="divide-y divide-line">
      {items.map((item) => (
        <div key={item.id} className="flex items-baseline justify-between gap-3 py-2 text-sm">
          <dt className="text-muted">{item.label}</dt><dd className="font-medium tabular-nums">{currency(item.amount)}</dd>
        </div>
      ))}
    </dl>
  );
}

function SpendTrend({ points }: { points: SpendTrendPoint[] }) {
  const max = Math.max(...points.map((point) => point.amount), 1);

  return (
    <ul className="divide-y divide-line">
      {points.map((point, index) => (
        <li key={point.month} className="grid grid-cols-[minmax(3rem,auto)_minmax(0,1fr)_minmax(4.5rem,auto)] items-center gap-3 py-2 text-xs">
          <span className="text-muted">{point.month}</span>
          <span aria-hidden="true" className="h-2 bg-surface-2">
            <span className={cn("block h-full", index === points.length - 1 ? "bg-accent" : "bg-info/60")} style={{ width: `${(point.amount / max) * 100}%` }} />
          </span>
          <span className="text-right tabular-nums">{currency(point.amount)}</span>
        </li>
      ))}
    </ul>
  );
}

function ExpenseForm({ initial, products, pending, error, onSubmit, onClose }: {
  initial?: Expense;
  products: Product[];
  pending: boolean;
  error: string | null;
  onSubmit: (input: ExpenseInput) => void;
  onClose: () => void;
}) {
  const [service, setService] = useState(initial?.service ?? "");
  const [category, setCategory] = useState(initial?.category ?? "");
  const [amount, setAmount] = useState(initial ? String(initial.amount) : "");
  const [billingPeriod, setBillingPeriod] = useState<BillingPeriod>(initial?.billingPeriod ?? "monthly");
  const [productId, setProductId] = useState(initial?.productId ?? "");

  return (
    <EditorDialog title={initial ? "Edit expense" : "Add expense"} onClose={onClose}>
      <form className="space-y-4" onSubmit={(event) => {
        event.preventDefault();
        onSubmit({ service, category, amount: Number(amount), billingPeriod, productId: productId || undefined });
      }}>
        <Field label="Service"><Input required autoFocus value={service} onChange={(event) => setService(event.target.value)} /></Field>
        <Field label="Category">
          <Input required list="expense-category-suggestions" value={category} onChange={(event) => setCategory(event.target.value)} />
          <datalist id="expense-category-suggestions">{suggestedSpendCategories.map((item) => <option key={item} value={item} />)}</datalist>
        </Field>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Amount (USD)"><Input required type="number" min="0" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} /></Field>
          <Field label="Billed">
            <Select value={billingPeriod} onChange={(event) => setBillingPeriod(event.target.value as BillingPeriod)}>
              <option value="monthly">Monthly</option><option value="yearly">Yearly</option>
            </Select>
          </Field>
        </div>
        <Field label="Product (optional)">
          <Select value={productId} onChange={(event) => setProductId(event.target.value)}>
            <option value="">Studio-wide</option>
            {products.map((product) => <option key={product.id} value={product.id}>{product.name}</option>)}
          </Select>
        </Field>
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        <div className="flex justify-end gap-2 border-t border-line pt-4">
          <Button type="button" variant="subtle" onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" disabled={pending}>{pending ? "Saving…" : initial ? "Save changes" : "Add expense"}</Button>
        </div>
      </form>
    </EditorDialog>
  );
}
