"use client";

import { useState } from "react";
import { useMealTypeFilter, MEAL_TYPE_CATEGORIES } from "../contexts/MealTypeFilterContext";
import { toneStyle } from "../lib/menu";
import { FilterIcon, HeaderButton, Sheet, Switch } from "./ui";

export function getMealTypeLabel(type: string): string {
  const category = MEAL_TYPE_CATEGORIES[type as keyof typeof MEAL_TYPE_CATEGORIES];
  return category?.label || type;
}

export default function MealTypeFilterSettings() {
  const [isOpen, setIsOpen] = useState(false);
  const { hiddenTypes, toggleType, showAllTypes, knownTypes } = useMealTypeFilter();

  // Only list meal types that have actually shown up on a menu (plus anything hidden)
  const allTypes = [...new Set([...knownTypes, ...hiddenTypes])].sort((a, b) =>
    getMealTypeLabel(a).localeCompare(getMealTypeLabel(b))
  );

  return (
    <>
      <HeaderButton label="Filter" count={hiddenTypes.size} onClick={() => setIsOpen(true)}>
        <FilterIcon />
      </HeaderButton>

      {isOpen && (
        <Sheet
          title="Meal types"
          subtitle="Switch off the ones you never eat."
          onClose={() => setIsOpen(false)}
        >
          {allTypes.length === 0 ? (
            <p className="text-sm text-muted py-8 text-center">
              Open a menu first and its meal types will show up here.
            </p>
          ) : (
            <>
              {hiddenTypes.size > 0 && (
                <button
                  onClick={showAllTypes}
                  className="text-sm font-medium text-accent hover:underline mb-1"
                >
                  Show all ({hiddenTypes.size} hidden)
                </button>
              )}
              <ul className="divide-y divide-line">
                {allTypes.map((type) => {
                  const isHidden = hiddenTypes.has(type);
                  const label = getMealTypeLabel(type);
                  return (
                    <li key={type} className="flex items-center justify-between gap-4 py-3">
                      <span className="flex items-center gap-2.5 min-w-0">
                        <span
                          style={toneStyle(type)}
                          className={`shrink-0 w-2 h-2 rounded-full tone-text bg-current ${isHidden ? "opacity-30" : ""}`}
                        />
                        <span className={`text-sm min-w-0 ${isHidden ? "text-faint line-through" : "text-ink"}`}>
                          {label}
                        </span>
                      </span>
                      <Switch
                        checked={!isHidden}
                        onChange={() => toggleType(type)}
                        label={`Show ${label}`}
                      />
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </Sheet>
      )}
    </>
  );
}
