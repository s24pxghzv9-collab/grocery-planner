import { describe, expect, it } from 'vitest';
import { buildShoppingList, formatQty } from './shopping';
import { addDays, weekStart } from './dates';
import type { Recipe } from '../types';

const r = (id: string, ingredients: Recipe['ingredients']): Recipe => ({ id, name: id, category: 'Other', tags: [], ingredients });

const recipes = {
  a: r('a', [
    { name: 'Brown onion', qty: 1, aisle: 'Produce' },
    { name: 'beef mince', qty: 500, unit: 'g', aisle: 'Meat & Seafood' },
    { name: 'salt', aisle: 'Spices & Sauces', staple: true },
  ]),
  b: r('b', [
    { name: 'brown onion', qty: 2, aisle: 'Produce' },
    { name: 'beef mince', qty: 0.6, unit: 'kg', aisle: 'Meat & Seafood' },
  ]),
};

describe('buildShoppingList', () => {
  it('shows the same ingredient in different units as one row with both amounts', () => {
    const items = buildShoppingList(
      ['d1', 'd2'],
      { d1: { kind: 'recipe', recipeId: 'p1' }, d2: { kind: 'recipe', recipeId: 'p2' } },
      {
        p1: r('p1', [{ name: 'Panko breadcrumbs', qty: 100, unit: 'g', aisle: 'Pantry' }]),
        p2: r('p2', [{ name: 'panko breadcrumbs', qty: 1, unit: 'cup', aisle: 'Pantry' }]),
      },
    );
    expect(items).toHaveLength(1);
    expect(formatQty(items[0])).toBe('100 g + 1 cup');
    expect(items[0].keys).toEqual(['panko breadcrumbs|g', 'panko breadcrumbs|cup']);
    expect(items[0].forMeals).toEqual(['p1', 'p2']);
  });

  it('keeps a merged row on the main list if only one recipe calls it a cupboard staple', () => {
    const items = buildShoppingList(
      ['d1', 'd2'],
      { d1: { kind: 'recipe', recipeId: 'p1' }, d2: { kind: 'recipe', recipeId: 'p2' } },
      {
        p1: r('p1', [{ name: 'olive oil', qty: 2, unit: 'tbsp', aisle: 'Pantry', staple: true }]),
        p2: r('p2', [{ name: 'olive oil', qty: 250, unit: 'ml', aisle: 'Pantry' }]),
      },
    );
    expect(items).toHaveLength(1);
    expect(items[0].staple).toBe(false);
  });

  it('merges the same ingredient across meals and records which meals need it', () => {
    const items = buildShoppingList(
      ['d1', 'd2', 'd3'],
      { d1: { kind: 'recipe', recipeId: 'a' }, d2: { kind: 'note', text: 'Out' }, d3: { kind: 'recipe', recipeId: 'b' } },
      recipes,
    );
    const onion = items.find((i) => i.name.toLowerCase() === 'brown onion')!;
    expect(onion.qty).toBe(3);
    expect(onion.forMeals).toEqual(['a', 'b']);
    const mince = items.find((i) => i.name === 'beef mince')!;
    expect(formatQty(mince)).toBe('1.1 kg');
    expect(items.find((i) => i.name === 'salt')?.staple).toBe(true);
    // Sorted by aisle: produce first
    expect(items[0].aisle).toBe('Produce');
  });

  it('ignores days with missing recipes', () => {
    expect(buildShoppingList(['d1'], { d1: { kind: 'recipe', recipeId: 'gone' } }, recipes)).toEqual([]);
  });
});

describe('formatQty', () => {
  it('uses fractions and plural word units', () => {
    expect(formatQty({ qty: 1.5 })).toBe('1½');
    expect(formatQty({ qty: 0.25 })).toBe('¼');
    expect(formatQty({ qty: 13, unit: 'clove' })).toBe('13 cloves');
    expect(formatQty({ qty: 1, unit: 'bunch' })).toBe('1 bunch');
    expect(formatQty({ qty: 1.5, unit: 'bunch' })).toBe('1½ bunches');
    expect(formatQty({ qty: 1500, unit: 'g' })).toBe('1½ kg');
    expect(formatQty({ qty: 2.4, unit: 'tbsp' })).toBe('2.4 tbsp');
  });
});

describe('dates', () => {
  it('finds the start of the week', () => {
    // 2026-11-24 is a Tuesday
    expect(weekStart('2026-11-24', 0)).toBe('2026-11-22');
    expect(weekStart('2026-11-24', 1)).toBe('2026-11-23');
    expect(weekStart('2026-11-22', 0)).toBe('2026-11-22');
    expect(addDays('2026-11-29', 3)).toBe('2026-12-02');
  });
});
