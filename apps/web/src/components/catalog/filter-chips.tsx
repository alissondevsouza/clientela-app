"use client";

import { cn } from "@/lib/utils";
import { CATALOG_FOCUS_RING } from "./styles";

type FilterOption<Id extends string> = { id: Id; label: string };

type FilterChipsProps<Id extends string> = {
  groupLabel: string;
  options: readonly FilterOption<Id>[];
  value: Id;
  onChange: (id: Id) => void;
};

export function FilterChips<Id extends string>({
  groupLabel,
  options,
  value,
  onChange,
}: FilterChipsProps<Id>) {
  return (
    <fieldset className="flex min-w-0 snap-x snap-proximity flex-wrap justify-center gap-2 overflow-x-auto px-0.5 pt-1 pb-[10px]">
      <legend className="sr-only">{groupLabel}</legend>
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          aria-pressed={option.id === value}
          onClick={() => onChange(option.id)}
          className={cn(
            "flex-none cursor-pointer rounded-[20px] border-[1.5px] px-[14px] py-[7px] text-[12.5px] font-medium",
            option.id === value
              ? "border-catalog-olive bg-catalog-olive text-white"
              : "border-catalog-gold bg-white text-catalog-olive",
            CATALOG_FOCUS_RING,
          )}
        >
          {option.label}
        </button>
      ))}
    </fieldset>
  );
}
