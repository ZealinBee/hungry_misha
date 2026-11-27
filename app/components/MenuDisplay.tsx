"use client";

import { Restaurant, SodexoDailyMenus } from "../types/sodexo";
import { JamixResponse } from "../types/juvenes";
import { useEffect, useMemo, useState } from "react";
import { useLanguage } from "../contexts/LanguageContext";
import { useMealTypeFilter } from "../contexts/MealTypeFilterContext";
import { useBlacklist } from "../contexts/BlacklistContext";
import { useFavorites, NotificationSettings } from "../contexts/FavoritesContext";
import { displayName } from "../data/restaurants";
import {
  MenuDay,
  MenuItem,
  MenuSection,
  formatDay,
  getDiet,
  isVeganCode,
  parseJamixDays,
  parseSodexoDays,
  todayDateNum,
  toneStyle,
} from "../lib/menu";
import { getMealTypeLabel } from "./MealTypeFilterSettings";
import FavoriteModal from "./FavoriteModal";
import { BanIcon, HeartIcon, PinIcon, Sheet, primaryButton, secondaryButton } from "./ui";

interface MenuDisplayProps {
  restaurant: Restaurant;
}

type RawMenu =
  | { kind: "jamix"; data: JamixResponse }
  | { kind: "sodexo"; data: SodexoDailyMenus };

// Sheet asking for an optional reason before blacklisting a dish
function BlacklistModal({
  foodName,
  restaurantName,
  onConfirm,
  onCancel,
}: {
  foodName: string;
  restaurantName: string;
  onConfirm: (reason?: string) => void;
  onCancel: () => void;
}) {
  const [reason, setReason] = useState("");

  return (
    <Sheet
      title="Blacklist this dish"
      subtitle={
        <>
          <span className="text-ink font-medium">{foodName}</span> · {restaurantName}
        </>
      }
      onClose={onCancel}
      footer={
        <button onClick={() => onConfirm(reason.trim() || undefined)} className={`${primaryButton} w-full`}>
          Blacklist
        </button>
      }
    >
      <label className="block text-sm text-muted mb-2" htmlFor="blacklist-reason">
        Why? (optional)
      </label>
      <textarea
        id="blacklist-reason"
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        placeholder="Allergic, too spicy, just no…"
        className="w-full px-4 py-3 rounded-2xl border border-line bg-surface text-ink text-sm placeholder:text-faint resize-none focus:outline-none focus:border-accent"
        rows={2}
      />
    </Sheet>
  );
}

// Horizontal day picker: one chip per upcoming day that has a menu
function DayPicker({
  days,
  today,
  activeDate,
  onSelect,
  hasFavorite,
}: {
  days: MenuDay[];
  today: number;
  activeDate: number;
  onSelect: (date: number) => void;
  hasFavorite: (day: MenuDay) => boolean;
}) {
  return (
    <div className="sticky top-0 z-10 -mx-4 px-4 lg:mx-0 lg:px-0 py-2 bg-bg/95 backdrop-blur">
      <div className="flex gap-1 sm:gap-1.5 overflow-x-auto no-scrollbar" role="tablist" aria-label="Day">
        {days.map((day) => {
          const active = day.date === activeDate;
          const label = formatDay(day.date, today);
          const favorite = hasFavorite(day);
          return (
            <button
              key={day.date}
              role="tab"
              aria-selected={active}
              aria-label={`${label.relative ? `${label.relative}, ` : ""}${label.long}${favorite ? ", has a favorite" : ""}`}
              onClick={() => onSelect(day.date)}
              className={`relative flex-1 min-w-10 lg:max-w-20 h-14 flex flex-col items-center justify-center rounded-2xl transition-colors ${
                active ? "bg-ink text-bg" : "bg-soft text-ink hover:bg-line"
              }`}
            >
              <span className={`text-[10px] font-semibold uppercase tracking-wider ${active ? "opacity-80" : "text-muted"}`}>
                {day.date === today ? "Today" : label.weekdayShort}
              </span>
              <span className="text-base font-semibold leading-tight">{label.dayOfMonth}</span>
              {favorite && (
                <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-accent" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function ItemRow({
  item,
  expanded,
  onToggle,
  isBlacklisted,
  blacklistReason,
  onBlacklist,
  onRestore,
  isFavorite,
  onFavorite,
  onUnfavorite,
}: {
  item: MenuItem;
  expanded: boolean;
  onToggle: () => void;
  isBlacklisted: boolean;
  blacklistReason?: string;
  onBlacklist: () => void;
  onRestore: () => void;
  isFavorite: boolean;
  onFavorite: () => void;
  onUnfavorite: () => void;
}) {
  const vegan = item.dietCodes.some(isVeganCode);
  // Collapsed rows only show the codes people scan for; everything else is in the details
  const shortCodes = item.dietCodes
    .filter((code) => !isVeganCode(code))
    .map((code) => getDiet(code)!.short)
    .filter((short) => short !== "Mu");

  return (
    <li>
      <div className="flex items-start gap-1">
        <button
          onClick={onToggle}
          aria-expanded={expanded}
          className="flex-1 min-w-0 text-left py-2.5"
        >
          <span
            className={`text-[15px] leading-snug font-medium ${
              isBlacklisted ? "text-faint line-through" : "text-ink"
            }`}
          >
            {item.name}
          </span>{" "}
          {isBlacklisted ? (
            <span className="ml-1 text-[11px] font-semibold text-danger whitespace-nowrap">Blacklisted</span>
          ) : (
            (vegan || shortCodes.length > 0) && (
              <span className="ml-1 text-[11px] font-semibold tracking-wide text-faint whitespace-nowrap">
                {vegan && <span className="text-success">Vegan</span>}
                {vegan && shortCodes.length > 0 && " · "}
                {shortCodes.join(" · ")}
              </span>
            )
          )}
        </button>
        <button
          onClick={isFavorite ? onUnfavorite : onFavorite}
          aria-label={isFavorite ? `Remove ${item.name} from favorites` : `Add ${item.name} to favorites`}
          aria-pressed={isFavorite}
          className={`shrink-0 -mr-2 w-10 h-10 grid place-items-center rounded-full transition-colors ${
            isFavorite ? "text-accent" : "text-faint/70 hover:text-accent"
          }`}
        >
          <HeartIcon filled={isFavorite} className="w-[18px] h-[18px]" />
        </button>
      </div>

      {expanded && (
        <div className="pb-3 space-y-2.5 animate-fade-in">
          {item.dietCodes.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {item.dietCodes.map((code) => (
                <span
                  key={code}
                  className="px-2.5 py-0.5 rounded-full bg-surface border border-line text-xs text-ink"
                >
                  {getDiet(code)!.label}
                </span>
              ))}
            </div>
          )}
          {item.allergens && (
            <p className="text-xs leading-relaxed text-muted">
              <span className="font-semibold text-ink">Allergens</span> {item.allergens}
            </p>
          )}
          {item.price && (
            <p className="text-xs text-muted">
              <span className="font-semibold text-ink">Price</span> {item.price}
            </p>
          )}
          {isBlacklisted && blacklistReason && (
            <p className="text-xs text-muted">
              <span className="font-semibold text-danger">Blacklisted</span> {blacklistReason}
            </p>
          )}
          <button
            onClick={isBlacklisted ? onRestore : onBlacklist}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-surface border border-line text-xs font-medium text-ink hover:border-ink transition-colors"
          >
            <BanIcon className="w-3.5 h-3.5" />
            {isBlacklisted ? "Remove from blacklist" : "Blacklist"}
          </button>
        </div>
      )}
    </li>
  );
}

function LoadingSkeleton() {
  return (
    <div className="animate-pulse" aria-label="Loading menu" role="status">
      <div className="flex gap-1.5 py-2">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="flex-1 lg:max-w-20 h-14 rounded-2xl bg-soft" />
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 mt-4">
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className="h-32 rounded-3xl bg-soft" />
        ))}
      </div>
    </div>
  );
}

export default function MenuDisplay({ restaurant }: MenuDisplayProps) {
  const { language } = useLanguage();
  const { isTypeHidden, hideType, addKnownType } = useMealTypeFilter();
  const { isBlacklisted, getBlacklistReason, blacklistItem, restoreItem } = useBlacklist();
  const { isFavorite, addFavorite, removeFavorite, requestNotificationPermission, notificationPermission } = useFavorites();
  const [raw, setRaw] = useState<RawMenu | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadCount, setReloadCount] = useState(0);
  // Kept across restaurants so you can compare the same day in different places
  const [selectedDate, setSelectedDate] = useState<number | null>(null);
  const [expandedItem, setExpandedItem] = useState<string | null>(null);
  const [blacklistModalFood, setBlacklistModalFood] = useState<string | null>(null);
  const [favoriteModalFood, setFavoriteModalFood] = useState<{ name: string; category: string } | null>(null);

  const isJamix = restaurant.provider === "juvenes" || restaurant.provider === "campusravita";

  // Get restaurant ID - use unique identifier based on provider
  const restaurantId = isJamix
    ? `${restaurant.provider}-${restaurant.customerId}-${restaurant.kitchenId}`
    : `sodexo-${restaurant.id}`;

  const handleConfirmBlacklist = (reason?: string) => {
    if (blacklistModalFood) {
      blacklistItem(blacklistModalFood, restaurantId, restaurant.name, reason);
      setBlacklistModalFood(null);
    }
  };

  const handleConfirmFavorite = (notification: NotificationSettings) => {
    if (favoriteModalFood) {
      addFavorite(
        favoriteModalFood.name,
        restaurantId,
        restaurant.name,
        favoriteModalFood.category,
        notification
      );
      setFavoriteModalFood(null);
    }
  };

  useEffect(() => {
    // Ignore responses for a restaurant the user has already navigated away from
    let cancelled = false;

    async function fetchMenu() {
      setLoading(true);
      setError(null);
      setRaw(null);
      setExpandedItem(null);

      try {
        if (isJamix) {
          // JAMIX API (used by both Juvenes and Campusravita)
          const response = await fetch(
            `/api/juvenes/${restaurant.customerId}/${restaurant.kitchenId}`
          );
          if (!response.ok) throw new Error("Failed to fetch menu");
          const data: JamixResponse = await response.json();
          if (!cancelled) setRaw({ kind: "jamix", data });
        } else {
          const response = await fetch(`/api/menu/${restaurant.id}`);
          if (!response.ok) throw new Error("Failed to fetch menu");
          const data: SodexoDailyMenus = await response.json();
          if (!cancelled) setRaw({ kind: "sodexo", data });
        }
      } catch (err) {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "An error occurred");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchMenu();
    return () => {
      cancelled = true;
    };
  }, [restaurant.id, isJamix, restaurant.customerId, restaurant.kitchenId, reloadCount]);

  const today = todayDateNum();

  const days: MenuDay[] = useMemo(() => {
    if (!raw) return [];
    return raw.kind === "jamix"
      ? parseJamixDays(raw.data, today)
      : parseSodexoDays(raw.data, language, today);
  }, [raw, language, today]);

  // Let the meal type filter know which types exist
  useEffect(() => {
    const types = new Set(days.flatMap((day) => day.sections.map((section) => section.category)));
    types.forEach((type) => addKnownType(type));
  }, [days, addKnownType]);

  const header = (
    <div className="mb-1 lg:mb-4">
      <h2 className="hidden lg:block font-serif text-4xl font-bold tracking-tight">
        {displayName(restaurant)}
      </h2>
      <p className="flex items-center gap-3 text-sm text-muted mt-1 lg:mt-2">
        <span className="truncate">{restaurant.address}</span>
        <a
          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${restaurant.name} ${restaurant.address} ${restaurant.city}`)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="shrink-0 inline-flex items-center gap-1 font-medium text-accent hover:underline"
        >
          <PinIcon className="w-4 h-4" />
          Map
        </a>
      </p>
    </div>
  );

  if (loading) {
    return (
      <div>
        {header}
        <LoadingSkeleton />
      </div>
    );
  }

  if (error) {
    return (
      <div>
        {header}
        <div className="py-14 text-center">
          <p className="font-serif text-xl font-bold">Couldn&apos;t load the menu</p>
          <p className="text-sm text-muted mt-2 mb-5">
            The restaurant&apos;s menu service didn&apos;t answer. It usually comes back quickly.
          </p>
          <button onClick={() => setReloadCount((n) => n + 1)} className={secondaryButton}>
            Try again
          </button>
        </div>
      </div>
    );
  }

  if (days.length === 0) {
    return (
      <div>
        {header}
        <div className="py-14 text-center">
          <p className="font-serif text-xl font-bold">Nothing on the menu</p>
          <p className="text-sm text-muted mt-2">
            This restaurant hasn&apos;t published a menu for the coming days.
          </p>
        </div>
      </div>
    );
  }

  const activeDay = days.find((day) => day.date === selectedDate) ?? days[0];
  const activeLabel = formatDay(activeDay.date, today);
  const visibleSections = activeDay.sections.filter((section) => !isTypeHidden(section.category));
  const hiddenCount = activeDay.sections.length - visibleSections.length;

  const dayHasFavorite = (day: MenuDay) =>
    day.sections.some((section) => section.items.some((item) => isFavorite(item.name, restaurantId)));

  const renderSection = (section: MenuSection) => (
    <section
      key={section.key}
      style={toneStyle(section.category)}
      className="tone-card rounded-3xl px-4 pt-3.5 pb-1.5"
    >
      <div className="flex items-center justify-between gap-3">
        <h3 className="eyebrow tone-text flex items-center gap-1.5 min-w-0">
          <span className="shrink-0 w-1.5 h-1.5 rounded-full bg-current" />
          <span className="truncate">{getMealTypeLabel(section.category)}</span>
        </h3>
        <button
          onClick={() => hideType(section.category)}
          title={`Hide all "${getMealTypeLabel(section.category)}" meals`}
          className="shrink-0 text-xs text-faint hover:text-ink transition-colors"
        >
          Hide
        </button>
      </div>
      <ul className="divide-y divide-line">
        {section.items.map((item, index) => {
          const itemKey = `${activeDay.date}:${section.key}:${index}`;
          return (
            <ItemRow
              key={itemKey}
              item={item}
              expanded={expandedItem === itemKey}
              onToggle={() => setExpandedItem(expandedItem === itemKey ? null : itemKey)}
              isBlacklisted={isBlacklisted(item.name, restaurantId)}
              blacklistReason={getBlacklistReason(item.name, restaurantId)}
              onBlacklist={() => setBlacklistModalFood(item.name)}
              onRestore={() => restoreItem(item.name, restaurantId)}
              isFavorite={isFavorite(item.name, restaurantId)}
              onFavorite={() => setFavoriteModalFood({ name: item.name, category: section.category })}
              onUnfavorite={() => removeFavorite(item.name, restaurantId)}
            />
          );
        })}
      </ul>
    </section>
  );

  return (
    <div>
      {blacklistModalFood && (
        <BlacklistModal
          foodName={blacklistModalFood}
          restaurantName={displayName(restaurant)}
          onConfirm={handleConfirmBlacklist}
          onCancel={() => setBlacklistModalFood(null)}
        />
      )}

      {favoriteModalFood && (
        <FavoriteModal
          foodName={favoriteModalFood.name}
          restaurantName={displayName(restaurant)}
          onConfirm={handleConfirmFavorite}
          onCancel={() => setFavoriteModalFood(null)}
          requestNotificationPermission={requestNotificationPermission}
          notificationPermission={notificationPermission}
        />
      )}

      {header}

      {days.length > 1 && (
        <DayPicker
          days={days}
          today={today}
          activeDate={activeDay.date}
          onSelect={(date) => {
            setSelectedDate(date);
            setExpandedItem(null);
          }}
          hasFavorite={dayHasFavorite}
        />
      )}

      <p className="text-sm text-muted mt-2 mb-3">
        {activeLabel.relative && <span className="font-semibold text-ink">{activeLabel.relative} · </span>}
        {activeLabel.long}
      </p>

      {visibleSections.length > 0 ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 items-start">
          {visibleSections.map(renderSection)}
        </div>
      ) : (
        <p className="text-center text-sm text-muted py-10">
          Everything on this day is hidden by your meal type filter.
        </p>
      )}

      {hiddenCount > 0 && visibleSections.length > 0 && (
        <p className="text-xs text-faint mt-4">
          {hiddenCount} meal type{hiddenCount !== 1 ? "s" : ""} hidden by your filter.
        </p>
      )}
    </div>
  );
}
