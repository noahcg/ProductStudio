import { getSpend } from "@/lib/data";
import { LinkButton, WorkspaceSection } from "@/components/ui";
import { currency } from "@/lib/utils";

export async function MonthlySpend() {
  const { categories, total } = await getSpend();

  return (
    <WorkspaceSection title="Monthly spend" action={<LinkButton href="/money">View expenses</LinkButton>}>
      <p className="text-xl font-semibold tabular-nums">{currency(total)}</p>
      {categories.length > 0 && (
        <dl className="mt-3 divide-y divide-line text-sm">
          {categories.map((category) => (
            <div key={category.label} className="flex justify-between gap-3 py-2">
              <dt className="text-muted">{category.label}</dt>
              <dd className="font-medium tabular-nums">{currency(category.amount)}</dd>
            </div>
          ))}
        </dl>
      )}
    </WorkspaceSection>
  );
}
