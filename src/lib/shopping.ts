import { AISLE_ORDER, type Aisle, type DayPlan, type Recipe } from '../types';

export interface ShoppingItem {
  key: string;
  name: string;
  qty?: number;
  unit?: string;
  aisle: Aisle;
  staple: boolean;
  /** Names of the meals that need this item. */
  forMeals: string[];
  /** Set when the same ingredient is needed in different units ("100 g + 1 cup"): one row, several amounts. */
  keys?: string[];
  qtyText?: string;
}

function normalise(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function itemKey(name: string, unit?: string): string {
  return `${normalise(name)}|${(unit ?? '').trim().toLowerCase()}`;
}

/**
 * Builds the merged shopping list for a set of days. Same ingredient + same unit
 * are summed ("2 onions" + "1 onion" = "3 onions").
 */
export function buildShoppingList(
  days: string[],
  plans: Record<string, DayPlan>,
  recipesById: Record<string, Recipe>,
): ShoppingItem[] {
  const items = new Map<string, ShoppingItem>();

  for (const day of days) {
    const plan = plans[day];
    if (plan?.kind !== 'recipe') continue;
    const recipe = recipesById[plan.recipeId];
    if (!recipe) continue;

    for (const raw of recipe.ingredients) {
      const ing = toBaseUnit(raw);
      const key = itemKey(ing.name, ing.unit);
      const existing = items.get(key);
      if (existing) {
        if (ing.qty != null) existing.qty = (existing.qty ?? 0) + ing.qty;
        if (!existing.forMeals.includes(recipe.name)) existing.forMeals.push(recipe.name);
      } else {
        items.set(key, {
          key,
          name: ing.name,
          qty: ing.qty,
          unit: ing.unit,
          aisle: ing.aisle,
          staple: !!ing.staple,
          forMeals: [recipe.name],
        });
      }
    }
  }

  return mergeSameName([...items.values()]).sort(
    (a, b) => AISLE_ORDER.indexOf(a.aisle) - AISLE_ORDER.indexOf(b.aisle) || a.name.localeCompare(b.name),
  );
}

/**
 * "100 g panko" and "1 cup panko" can't be added up, but they're one thing to pick up:
 * show a single row with both amounts. The row keeps every underlying key so ticks
 * made before the rows were merged still count.
 */
function mergeSameName(items: ShoppingItem[]): ShoppingItem[] {
  const byName = new Map<string, ShoppingItem>();
  for (const item of items) {
    const name = normalise(item.name);
    const first = byName.get(name);
    if (!first) {
      byName.set(name, item);
      continue;
    }
    first.keys = [...(first.keys ?? [first.key]), item.key];
    first.qtyText = [first.qtyText ?? formatQty(first), formatQty(item)].filter(Boolean).join(' + ');
    first.staple = first.staple && item.staple;
    for (const m of item.forMeals) if (!first.forMeals.includes(m)) first.forMeals.push(m);
  }
  return [...byName.values()];
}

/** kg → g and L → ml, so "1 kg potatoes" and "500 g potatoes" add up. */
function toBaseUnit<T extends { qty?: number; unit?: string }>(ing: T): T {
  const unit = ing.unit?.trim().toLowerCase();
  if (ing.qty != null && unit === 'kg') return { ...ing, qty: ing.qty * 1000, unit: 'g' };
  if (ing.qty != null && unit === 'l') return { ...ing, qty: ing.qty * 1000, unit: 'ml' };
  return ing;
}

const FRACTIONS: [number, string][] = [
  [0.25, '¼'],
  [0.33, '⅓'],
  [0.5, '½'],
  [0.67, '⅔'],
  [0.75, '¾'],
];

/** 1.5 -> "1½", 0.25 -> "¼", 2.4 -> "2.4". */
function nice(n: number): string {
  const whole = Math.floor(n);
  const frac = n - whole;
  if (frac < 0.01) return String(whole);
  const match = FRACTIONS.find(([v]) => Math.abs(frac - v) < 0.03);
  if (match) return (whole || '') + match[1];
  return String(Math.round(n * 100) / 100);
}

/** Units that read as words and take a plural ("2 cloves", "3 bunches"). */
const WORD_UNITS: Record<string, string> = {
  clove: 'cloves',
  bunch: 'bunches',
  tin: 'tins',
  jar: 'jars',
  tub: 'tubs',
  pack: 'packs',
  bag: 'bags',
  sheet: 'sheets',
  slice: 'slices',
  sprig: 'sprigs',
  stalk: 'stalks',
  head: 'heads',
  knob: 'knobs',
  pinch: 'pinches',
  cup: 'cups',
};

/** "500 g", "1½ kg", "3 cloves", "½" (for countable items). */
export function formatQty(item: { qty?: number; unit?: string; qtyText?: string }): string {
  if (item.qtyText) return item.qtyText;
  if (item.qty == null) return '';
  let { qty } = item;
  let unit = item.unit ?? '';
  if (unit === 'g' && qty >= 1000) {
    qty /= 1000;
    unit = 'kg';
  } else if (unit === 'ml' && qty >= 1000) {
    qty /= 1000;
    unit = 'L';
  }
  if (WORD_UNITS[unit] && qty > 1) unit = WORD_UNITS[unit];
  return unit ? `${nice(qty)} ${unit}` : nice(qty);
}

export function groupByAisle<T extends { aisle: Aisle }>(items: T[]): [Aisle, T[]][] {
  const groups = new Map<Aisle, T[]>();
  for (const item of items) {
    const list = groups.get(item.aisle) ?? [];
    list.push(item);
    groups.set(item.aisle, list);
  }
  return AISLE_ORDER.filter((a) => groups.has(a)).map((a) => [a, groups.get(a)!]);
}
