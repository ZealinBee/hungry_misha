"use client";

import { useState } from "react";
import { Restaurant } from "./types/sodexo";
import RestaurantSelector from "./components/RestaurantSelector";
import MenuDisplay from "./components/MenuDisplay";
import LanguageToggle from "./components/LanguageToggle";
import MealTypeFilterSettings from "./components/MealTypeFilterSettings";
import { LanguageProvider } from "./contexts/LanguageContext";
import { MealTypeFilterProvider } from "./contexts/MealTypeFilterContext";
import { BlacklistProvider } from "./contexts/BlacklistContext";
import { FavoritesProvider } from "./contexts/FavoritesContext";
import BlacklistSettings from "./components/BlacklistSettings";
import FavoritesSettings from "./components/FavoritesSettings";

export default function Home() {
  const [selectedRestaurant, setSelectedRestaurant] =
    useState<Restaurant | null>(null);

  return (
    <LanguageProvider>
      <MealTypeFilterProvider>
        <BlacklistProvider>
          <FavoritesProvider>
            <div className="min-h-dvh flex flex-col bg-bg text-ink">
              <header className="border-b border-line">
                <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between gap-2">
                  <h1 className="min-w-0 truncate font-serif text-lg sm:text-xl font-bold tracking-tight">
                    Misha Hungry
                  </h1>
                  <div className="shrink-0 flex items-center gap-0.5 md:gap-1">
                    <FavoritesSettings />
                    <BlacklistSettings />
                    <MealTypeFilterSettings />
                    <LanguageToggle />
                  </div>
                </div>
              </header>

              <main className="flex-1 w-full max-w-6xl mx-auto px-4 pt-4 pb-10 lg:pt-10 lg:grid lg:grid-cols-[280px_1fr] lg:gap-14">
                <RestaurantSelector
                  selectedRestaurant={selectedRestaurant}
                  onSelectRestaurant={setSelectedRestaurant}
                />

                <section className="min-w-0">
                  {selectedRestaurant ? (
                    <MenuDisplay restaurant={selectedRestaurant} />
                  ) : (
                    <div className="hidden lg:block py-24 max-w-md">
                      <h2 className="font-serif text-5xl leading-[1.1] font-bold tracking-tight">
                        What&apos;s for lunch?
                      </h2>
                      <p className="text-lg text-muted mt-4">
                        Pick a restaurant on the left to see what it&apos;s serving
                        today and for the rest of the week.
                      </p>
                    </div>
                  )}
                </section>
              </main>

              <footer className="border-t border-line">
                <div className="max-w-6xl mx-auto px-4 py-5 text-center text-xs text-faint">
                  Menus from Sodexo, Juvenes and Campusravita. Prices and availability may vary.
                </div>
              </footer>
            </div>
          </FavoritesProvider>
        </BlacklistProvider>
      </MealTypeFilterProvider>
    </LanguageProvider>
  );
}
