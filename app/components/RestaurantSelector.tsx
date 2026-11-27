"use client";

import { Restaurant } from "../types/sodexo";
import {
  restaurants,
  citiesWithRestaurants,
  displayName,
  providerLabel,
} from "../data/restaurants";
import { useState, useEffect, useCallback } from "react";
import { CheckIcon, ChevronDownIcon, Sheet } from "./ui";

interface RestaurantSelectorProps {
  selectedRestaurant: Restaurant | null;
  onSelectRestaurant: (restaurant: Restaurant | null) => void;
}

export default function RestaurantSelector({
  selectedRestaurant,
  onSelectRestaurant,
}: RestaurantSelectorProps) {
  const [selectedCity, setSelectedCity] = useState<string>("");
  const [hiddenRestaurants, setHiddenRestaurants] = useState<string[]>([]);
  const [isInitialized, setIsInitialized] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);

  // Load from localStorage on mount
  useEffect(() => {
    const savedCity = localStorage.getItem("defaultCity") || "Tampere";
    const savedHidden = JSON.parse(localStorage.getItem("hiddenRestaurants") || "[]");
    setSelectedCity(savedCity);
    setHiddenRestaurants(savedHidden);
    setIsInitialized(true);
  }, []);

  // Save city to localStorage
  useEffect(() => {
    if (isInitialized) {
      localStorage.setItem("defaultCity", selectedCity);
    }
  }, [selectedCity, isInitialized]);

  // Save hidden restaurants to localStorage
  useEffect(() => {
    if (isInitialized) {
      localStorage.setItem("hiddenRestaurants", JSON.stringify(hiddenRestaurants));
    }
  }, [hiddenRestaurants, isInitialized]);

  // Auto-select the restaurant last used in this city
  const selectDefaultRestaurant = useCallback((city: string) => {
    const defaultRestaurantId = localStorage.getItem(`defaultRestaurant_${city}`);
    if (defaultRestaurantId) {
      const restaurant = restaurants.find((r) => r.id === defaultRestaurantId);
      if (restaurant && !hiddenRestaurants.includes(restaurant.id)) {
        onSelectRestaurant(restaurant);
      }
    }
  }, [hiddenRestaurants, onSelectRestaurant]);

  useEffect(() => {
    if (isInitialized && selectedCity) {
      selectDefaultRestaurant(selectedCity);
    }
  }, [isInitialized, selectedCity, selectDefaultRestaurant]);

  const closeSheet = useCallback(() => {
    setSheetOpen(false);
    setIsEditing(false);
  }, []);

  // Remember the selected restaurant as the default for its city
  const handleSelectRestaurant = (restaurant: Restaurant) => {
    onSelectRestaurant(restaurant);
    if (selectedCity) {
      localStorage.setItem(`defaultRestaurant_${selectedCity}`, restaurant.id);
    }
    closeSheet();
  };

  const hideRestaurant = (restaurantId: string) => {
    setHiddenRestaurants((prev) => [...prev, restaurantId]);
    if (selectedRestaurant?.id === restaurantId) {
      onSelectRestaurant(null);
    }
  };

  const restoreRestaurant = (restaurantId: string) => {
    setHiddenRestaurants((prev) => prev.filter((id) => id !== restaurantId));
  };

  const inCity = selectedCity
    ? restaurants.filter((r) => r.city === selectedCity)
    : restaurants;
  const visibleRestaurants = inCity.filter((r) => !hiddenRestaurants.includes(r.id));
  const hiddenRestaurantsList = restaurants.filter((r) => hiddenRestaurants.includes(r.id));

  const cityPill = (city: string, label: string) => {
    const active = selectedCity === city;
    return (
      <button
        key={label}
        onClick={() => setSelectedCity(city)}
        aria-pressed={active}
        className={`h-8 px-3.5 rounded-full text-sm font-medium transition-colors ${
          active ? "bg-ink text-bg" : "bg-soft text-muted hover:text-ink"
        }`}
      >
        {label}
      </button>
    );
  };

  // The same picker is used in the desktop sidebar, the mobile sheet and the first-visit screen
  const picker = (
    <div>
      <div className="flex flex-wrap gap-1.5">
        {citiesWithRestaurants.map((city) => cityPill(city, city))}
        {cityPill("", "All")}
      </div>

      <ul className="mt-4 -mx-2">
        {visibleRestaurants.map((restaurant) => {
          const selected = selectedRestaurant?.id === restaurant.id;
          return (
            <li key={restaurant.id} className="flex items-center gap-2">
              <button
                onClick={() => handleSelectRestaurant(restaurant)}
                aria-current={selected ? "true" : undefined}
                className={`flex-1 min-w-0 flex items-center gap-3 text-left px-3 py-2.5 rounded-2xl transition-colors ${
                  selected ? "bg-soft" : "hover:bg-soft"
                }`}
              >
                <span className="flex-1 min-w-0">
                  <span className="block text-[15px] font-medium text-ink truncate">
                    {displayName(restaurant)}
                  </span>
                  <span className="block text-xs text-muted truncate mt-0.5">
                    {providerLabel(restaurant)} · {restaurant.address.split(",")[0]}
                    {!selectedCity && `, ${restaurant.city}`}
                  </span>
                </span>
                {selected && !isEditing && <CheckIcon className="w-5 h-5 shrink-0 text-accent" />}
              </button>
              {isEditing && (
                <button
                  onClick={() => hideRestaurant(restaurant.id)}
                  className="shrink-0 h-8 px-3 mr-2 rounded-full border border-line text-xs font-medium text-muted hover:text-ink hover:bg-soft transition-colors"
                >
                  Hide
                </button>
              )}
            </li>
          );
        })}
      </ul>

      {visibleRestaurants.length === 0 && (
        <p className="text-sm text-muted py-6 text-center">
          No restaurants to show here.
        </p>
      )}

      {isEditing && hiddenRestaurantsList.length > 0 && (
        <div className="mt-4 pt-4 border-t border-line">
          <p className="eyebrow text-faint mb-1">Hidden</p>
          <ul>
            {hiddenRestaurantsList.map((restaurant) => (
              <li key={restaurant.id} className="flex items-center gap-2 py-2">
                <span className="flex-1 min-w-0">
                  <span className="block text-sm text-muted truncate">{displayName(restaurant)}</span>
                  <span className="block text-xs text-faint truncate">{restaurant.city}</span>
                </span>
                <button
                  onClick={() => restoreRestaurant(restaurant.id)}
                  className="shrink-0 h-8 px-3 rounded-full border border-line text-xs font-medium text-ink hover:bg-soft transition-colors"
                >
                  Show
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <button
        onClick={() => setIsEditing(!isEditing)}
        className="mt-3 text-sm font-medium text-muted hover:text-ink transition-colors"
      >
        {isEditing
          ? "Done"
          : hiddenRestaurantsList.length > 0
            ? `Edit list · ${hiddenRestaurantsList.length} hidden`
            : "Edit list"}
      </button>
    </div>
  );

  return (
    <>
      {/* Desktop: always-visible sidebar */}
      <aside className="hidden lg:block lg:sticky lg:top-8 lg:self-start">
        <h2 className="eyebrow text-faint mb-3">Restaurants</h2>
        {picker}
      </aside>

      {/* Mobile: the restaurant name is the switcher, so the menu starts at the top of the screen */}
      <div className="lg:hidden">
        {selectedRestaurant ? (
          <button
            onClick={() => setSheetOpen(true)}
            aria-haspopup="dialog"
            className="w-full text-left"
          >
            <span className="eyebrow text-faint block">
              {providerLabel(selectedRestaurant)} · {selectedRestaurant.city}
            </span>
            <span className="flex items-center gap-1.5 mt-0.5">
              <span className="font-serif text-2xl font-bold tracking-tight truncate">
                {displayName(selectedRestaurant)}
              </span>
              <span className="shrink-0 w-7 h-7 grid place-items-center rounded-full bg-soft">
                <ChevronDownIcon className="w-4 h-4" />
              </span>
            </span>
          </button>
        ) : (
          isInitialized && (
            <div>
              <h2 className="font-serif text-[1.75rem] leading-tight font-bold tracking-tight">
                What&apos;s for lunch?
              </h2>
              <p className="text-sm text-muted mt-1 mb-5">Pick a restaurant to see its menu.</p>
              {picker}
            </div>
          )
        )}
      </div>

      {sheetOpen && (
        <Sheet title="Restaurants" onClose={closeSheet}>
          {picker}
        </Sheet>
      )}
    </>
  );
}
