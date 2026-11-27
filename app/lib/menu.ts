import { JamixResponse } from "../types/juvenes";
import { SodexoDailyMenus } from "../types/sodexo";

// One provider-independent shape for the UI: days -> sections -> items
export interface MenuItem {
  name: string;
  dietCodes: string[];
  allergens?: string;
  price?: string;
}

export interface MenuSection {
  key: string;
  category: string; // meal type, e.g. "LUNCH" - used by the meal type filter
  items: MenuItem[];
}

export interface MenuDay {
  date: number; // YYYYMMDD
  sections: MenuSection[];
}

// How many upcoming days with food to offer in the day picker
export const MAX_DAYS = 7;

// ---------- Dates (menus are published in Finnish time) ----------

function helsinkiParts(date: Date): { year: number; month: number; day: number } {
  const [year, month, day] = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Helsinki",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  })
    .format(date)
    .split("-")
    .map(Number);
  return { year, month, day };
}

export function todayDateNum(): number {
  const { year, month, day } = helsinkiParts(new Date());
  return year * 10000 + month * 100 + day;
}

// The next `count` calendar days starting today, as YYYYMMDD numbers
export function upcomingDateNums(count: number): number[] {
  const { year, month, day } = helsinkiParts(new Date());
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(Date.UTC(year, month - 1, day + i, 12));
    return d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate();
  });
}

export function dateNumToIso(dateNum: number): string {
  const s = String(dateNum);
  return `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`;
}

function dateNumToUtc(dateNum: number): Date {
  return new Date(Date.UTC(Math.floor(dateNum / 10000), (Math.floor(dateNum / 100) % 100) - 1, dateNum % 100, 12));
}

export function formatDay(dateNum: number, today: number) {
  const date = dateNumToUtc(dateNum);
  const fmt = (options: Intl.DateTimeFormatOptions) =>
    date.toLocaleDateString("en-GB", { timeZone: "UTC", ...options });
  const diff = Math.round((date.getTime() - dateNumToUtc(today).getTime()) / 86400000);

  return {
    weekdayShort: fmt({ weekday: "short" }),
    dayOfMonth: dateNum % 100,
    long: fmt({ weekday: "long", day: "numeric", month: "long" }),
    relative: diff === 0 ? "Today" : diff === 1 ? "Tomorrow" : null,
  };
}

// ---------- Diet codes ----------

// Providers spell the same diets differently (Juvenes "VEG", Sodexo "Veg", Campusravita "Ve")
const DIET_LABELS: Record<string, { short: string; label: string }> = {
  g: { short: "G", label: "Gluten-free" },
  l: { short: "L", label: "Lactose-free" },
  vl: { short: "VL", label: "Low lactose" },
  m: { short: "M", label: "Milk-free" },
  mu: { short: "Mu", label: "Egg-free" },
  munaton: { short: "Mu", label: "Egg-free" },
  veg: { short: "Vegan", label: "Vegan" },
  ve: { short: "Vegan", label: "Vegan" },
};

export function getDiet(code: string): { short: string; label: string } | null {
  return DIET_LABELS[code.trim().toLowerCase()] ?? null;
}

export function isVeganCode(code: string): boolean {
  return getDiet(code)?.label === "Vegan";
}

function parseDietCodes(raw: string | null | undefined): string[] {
  if (!raw) return [];
  const seen = new Set<string>();
  const codes: string[] = [];
  for (const part of raw.split(",")) {
    const diet = getDiet(part);
    // Unknown markers ("*", "SIS.LUOMUA", ...) aren't diets - drop them
    if (diet && !seen.has(diet.label)) {
      seen.add(diet.label);
      codes.push(part.trim());
    }
  }
  return codes;
}

// ---------- Meal tones ----------

export type MealTone = "default" | "plant" | "soup" | "sweet" | "fresh" | "grill" | "bakery";

// First match wins, so "Fusion vege" and "Vegetarian soup" both read as plant-based
const MEAL_TONE_PATTERNS: [MealTone, RegExp][] = [
  ["plant", /veg|kasvis|green|roots/],
  ["soup", /keitto|soup/],
  ["sweet", /jälkiruo|dessert|sweet|makea/],
  ["bakery", /patonki|baguette|panini|sandwich|bread|leipä|breakfast|aamiai/],
  ["fresh", /salaatti|salad/],
  ["grill", /grill|burger|fusion|street|pizza|wok|bbq/],
];

// Which soft accent colour a meal type gets (CSS variable --tone-<name>)
export function getMealTone(category: string): MealTone {
  const text = category.toLowerCase();
  return MEAL_TONE_PATTERNS.find(([, pattern]) => pattern.test(text))?.[0] ?? "default";
}

export function toneStyle(category: string): Record<string, string> {
  return { "--tone": `var(--tone-${getMealTone(category)})` };
}

// ---------- JAMIX (Juvenes, Campusravita) ----------

// Menu types (lowercased menuTypeName) that are not the restaurant's own student menu
const EXCLUDED_JAMIX_MENU_TYPES = new Set([
  "henkilöstölounas", // staff lunch - mostly duplicates the student lunch
  "ateriapalvelut koulu", // school catering cooked in the same kitchen
]);

// Allergens are the <strong>(...)</strong> parts of the ingredient list
function parseJamixAllergens(ingredients: string | undefined): string | undefined {
  if (!ingredients) return undefined;
  const matches = ingredients.match(/<strong>\(([^)]+)\)<\/strong>/g);
  if (!matches) return undefined;

  const allergens = new Map<string, string>();
  for (const match of matches) {
    const content = match.replace(/<\/?strong>/g, "").replace(/[()]/g, "");
    for (const part of content.split(",")) {
      const allergen = part.trim();
      if (allergen) allergens.set(allergen.toLowerCase(), allergen);
    }
  }
  return allergens.size > 0 ? Array.from(allergens.values()).join(", ") : undefined;
}

// API structure: kitchen[] -> menuTypes[] -> menus[] -> days[] -> mealoptions[] -> menuItems[]
// Each meal option is one plate (main + sides), so it becomes one section.
export function parseJamixDays(data: JamixResponse, today: number): MenuDay[] {
  if (!Array.isArray(data) || data.length === 0) return [];

  const sectionsByDate = new Map<number, MenuSection[]>();

  for (const menuType of data[0].menuTypes || []) {
    const menuTypeName = (menuType.menuTypeName || "").trim().toLowerCase();
    if (EXCLUDED_JAMIX_MENU_TYPES.has(menuTypeName)) continue;

    for (const menu of menuType.menus || []) {
      for (const day of menu.days || []) {
        // Never show past days
        if (day.date < today) continue;

        (day.mealoptions || []).forEach((mealoption, index) => {
          const items: MenuItem[] = (mealoption.menuItems || [])
            .filter((item) => item.name && item.name.trim())
            .map((item) => ({
              name: item.name.trim(),
              dietCodes: parseDietCodes(item.diets),
              allergens: parseJamixAllergens(item.ingredients),
            }));
          if (items.length === 0) return;

          if (!sectionsByDate.has(day.date)) sectionsByDate.set(day.date, []);
          sectionsByDate.get(day.date)!.push({
            key: `${menuType.menuTypeId}-${menu.menuId}-${mealoption.id}-${index}`,
            category: (mealoption.name || "").trim() || "Other",
            items,
          });
        });
      }
    }
  }

  return Array.from(sectionsByDate.entries())
    .sort(([a], [b]) => a - b)
    .slice(0, MAX_DAYS)
    .map(([date, sections]) => ({ date, sections }));
}

// ---------- Sodexo ----------

// Each Sodexo course is a complete dish; courses sharing a category become one section.
export function parseSodexoDays(data: SodexoDailyMenus, language: "en" | "fi", today: number): MenuDay[] {
  const days: MenuDay[] = [];

  for (const day of data.days || []) {
    if (day.date < today) continue;

    const sections = new Map<string, MenuSection>();
    for (const course of day.courses || []) {
      const en = (course.title_en || "").trim();
      const fi = (course.title_fi || "").trim();
      const name = (language === "en" ? en || fi : fi || en).replace(/\s+/g, " ");
      if (!name) continue;

      const category = (course.category || course.meal_category || "").trim() || "Other";
      const info = course.additionalDietInfo;
      const allergens =
        (language === "en" ? info?.allergens_en : info?.allergens_fi) || info?.allergens || undefined;

      if (!sections.has(category)) {
        sections.set(category, { key: category, category, items: [] });
      }
      sections.get(category)!.items.push({
        name,
        dietCodes: parseDietCodes(course.dietcodes),
        allergens: allergens?.replace(/\s+,/g, ",").trim() || undefined,
        price: course.price?.trim() || undefined,
      });
    }

    if (sections.size > 0) {
      days.push({ date: day.date, sections: Array.from(sections.values()) });
    }
  }

  return days.sort((a, b) => a.date - b.date).slice(0, MAX_DAYS);
}
