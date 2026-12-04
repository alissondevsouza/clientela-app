"use client";

import { useState } from "react";
import {
  BUDGET_FILTERS,
  type BudgetFilterId,
  CATEGORY_FILTERS,
  type CategoryFilterId,
  GIFT_CATALOG_CONTENT,
  GIFT_KITS,
} from "@/content/gift-catalog";
import { filterKits } from "@/lib/catalog/filters";
import { FilterChips } from "./filter-chips";
import { KitCard } from "./kit-card";

const { catalogSection } = GIFT_CATALOG_CONTENT;

// Os filtros são estado local; as escolhas de cor/select vivem no provider,
// então não se perdem quando a grade é refiltrada (RF-11).
export function KitBrowser() {
  const [budget, setBudget] = useState<BudgetFilterId>("all");
  const [category, setCategory] = useState<CategoryFilterId>("all");
  const kits = filterKits(GIFT_KITS, { budget, category });

  return (
    <>
      <FilterChips
        groupLabel="Orçamento"
        options={BUDGET_FILTERS}
        value={budget}
        onChange={setBudget}
      />
      <FilterChips
        groupLabel="Categoria"
        options={CATEGORY_FILTERS}
        value={category}
        onChange={setCategory}
      />
      <div className="mt-3 mb-[30px] grid grid-cols-[repeat(auto-fill,minmax(min(290px,100%),1fr))] gap-[18px]">
        {kits.length === 0 ? (
          <div className="p-[30px] text-center text-[14px]">
            {catalogSection.emptyMessage}
          </div>
        ) : (
          kits.map((kit) => <KitCard key={kit.id} kit={kit} />)
        )}
      </div>
    </>
  );
}
