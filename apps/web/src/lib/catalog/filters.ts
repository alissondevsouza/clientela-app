import type {
  BudgetFilterId,
  CategoryFilterId,
  GiftKit,
} from "../../content/gift-catalog";

export type KitFilters = {
  budget: BudgetFilterId;
  category: CategoryFilterId;
};

const ENTRY_BUDGET_LIMIT_CENTS = 8_000;
const LOW_BUDGET_LIMIT_CENTS = 10_000;
const MID_BUDGET_LIMIT_CENTS = 15_000;

function matchesBudget(priceCents: number, budget: BudgetFilterId): boolean {
  switch (budget) {
    case "all":
      return true;
    case "up-to-80":
      return priceCents <= ENTRY_BUDGET_LIMIT_CENTS;
    case "80-to-100":
      return (
        priceCents > ENTRY_BUDGET_LIMIT_CENTS &&
        priceCents <= LOW_BUDGET_LIMIT_CENTS
      );
    case "100-to-150":
      return (
        priceCents > LOW_BUDGET_LIMIT_CENTS &&
        priceCents <= MID_BUDGET_LIMIT_CENTS
      );
    case "above-150":
      return priceCents > MID_BUDGET_LIMIT_CENTS;
  }
}

export function filterKits(
  kits: readonly GiftKit[],
  filters: KitFilters,
): readonly GiftKit[] {
  return kits.filter(
    (kit) =>
      matchesBudget(kit.priceCents, filters.budget) &&
      (filters.category === "all" || kit.categories.includes(filters.category)),
  );
}
