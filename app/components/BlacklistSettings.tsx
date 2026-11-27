"use client";

import { useState } from "react";
import { useBlacklist } from "../contexts/BlacklistContext";
import { BanIcon, HeaderButton, Sheet } from "./ui";

export default function BlacklistSettings() {
  const [isOpen, setIsOpen] = useState(false);
  const { blacklistedItems, restoreItem, restoreAllItems, blacklistedCount } = useBlacklist();

  const items = Array.from(blacklistedItems.values()).sort(
    (a, b) => b.blacklistedAt - a.blacklistedAt
  );

  return (
    <>
      <HeaderButton label="Blacklist" count={blacklistedCount} onClick={() => setIsOpen(true)}>
        <BanIcon />
      </HeaderButton>

      {isOpen && (
        <Sheet
          title="Blacklist"
          subtitle="Dishes you've crossed out, per restaurant."
          onClose={() => setIsOpen(false)}
        >
          {items.length === 0 ? (
            <p className="text-sm text-muted py-8 text-center">
              Nothing here yet. Tap a dish on a menu, then &ldquo;Blacklist&rdquo;.
            </p>
          ) : (
            <>
              <button
                onClick={restoreAllItems}
                className="text-sm font-medium text-accent hover:underline mb-1"
              >
                Restore all
              </button>
              <ul className="divide-y divide-line">
                {items.map((item) => (
                  <li
                    key={`${item.restaurantId}:${item.name.toLowerCase()}`}
                    className="flex items-center gap-3 py-3"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-ink">{item.name}</p>
                      <p className="text-xs text-muted mt-0.5 truncate">
                        {item.restaurantName}
                        {item.reason && <> · {item.reason}</>}
                      </p>
                    </div>
                    <button
                      onClick={() => restoreItem(item.name, item.restaurantId)}
                      className="shrink-0 h-8 px-3 rounded-full border border-line text-xs font-medium text-ink hover:bg-soft transition-colors"
                    >
                      Restore
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Sheet>
      )}
    </>
  );
}
