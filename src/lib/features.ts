/**
 * Simple mode (the default): plan dinners and keep your own shopping list. The full app
 * (ingredient-built lists, recipe editing, the Recipes tab) is parked behind this switch,
 * not deleted. Open the app with ?full=1 to turn it on for that phone, ?full=0 to turn it off.
 */
const KEY = 'dinner-planner:full';

function read(): boolean {
  try {
    const q = new URLSearchParams(location.search).get('full');
    if (q === '1') localStorage.setItem(KEY, '1');
    if (q === '0') localStorage.removeItem(KEY);
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

export const FULL = read();

/**
 * Simple mode keeps one ongoing list rather than one per week, so items don't vanish when
 * the week rolls over. The server files list items under a date, so it gets a fixed one.
 */
export const SIMPLE_LIST = '2000-01-01';
