import { Check, Plus, Search, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { RECIPES, USED_CATEGORIES } from '../data/recipes';
import { addDays, dayName, shortDate } from '../lib/dates';
import { NOTE_ICON, QUICK_NOTES, recipeMeta, splitNote } from '../lib/plan';
import type { Category, DayPlan } from '../types';
import { catClass } from './Marker';
import { FULL } from '../lib/features';
import { Sheet } from './Sheet';

interface Props {
  day: string | null;
  plans: Record<string, DayPlan>;
  weekDays: string[];
  onPick: (day: string, plan: DayPlan | null, opts?: { stay?: boolean }) => void;
  /** A dinner that isn't in the recipes yet: make it, with this name, for this day. */
  onNewRecipe: (day: string, name: string) => void;
  onClose: () => void;
}

export function RecipePicker({ day, plans, weekDays, onPick, onNewRecipe, onClose }: Props) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<Category | null>(null);
  const [customNote, setCustomNote] = useState<string | null>(null);
  // After tapping Out / Takeaway / Leftovers: an optional "what are you doing?" box.
  const [detailFor, setDetailFor] = useState<string | null>(null);
  const [detail, setDetail] = useState('');
  // Typing a search: hide everything else so the results fit above the keyboard.
  const [searching, setSearching] = useState(false);
  useEffect(() => {
    setDetailFor(null);
    setSearching(false);
  }, [day]);

  // Recipes already used this week, or in the 7 days before it, to help avoid repeats.
  const recentUse = useMemo(() => {
    const thisWeek = new Set<string>();
    const lastWeek = new Set<string>();
    if (weekDays.length === 0) return { thisWeek, lastWeek };
    for (const d of weekDays) {
      const p = plans[d];
      if (p?.kind === 'recipe' && d !== day) thisWeek.add(p.recipeId);
    }
    for (let i = 1; i <= 7; i++) {
      const p = plans[addDays(weekDays[0], -i)];
      if (p?.kind === 'recipe') lastWeek.add(p.recipeId);
    }
    return { thisWeek, lastWeek };
  }, [plans, weekDays, day]);

  // RECIPES is replaced when recipes change (including ones added on the other phone),
  // so depend on it: otherwise the list stays as it was when the picker opened.
  const all = RECIPES;
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return all.filter(
      (r) =>
        (!category || r.category === category) &&
        (!q ||
          r.name.toLowerCase().includes(q) ||
          r.tags.some((t) => t.toLowerCase().includes(q)) ||
          r.ingredients.some((i) => i.name.toLowerCase().includes(q))),
    );
  }, [all, query, category]);

  if (!day) return null;
  const current = plans[day];
  const planned = weekDays.filter((d) => plans[d]).length;

  const pick = (plan: DayPlan | null) => {
    setQuery('');
    setCustomNote(null);
    setDetailFor(null);
    setSearching(false);
    onPick(day, plan);
  };

  const currentNote = current?.kind === 'note' ? splitNote(current.text) : null;
  const isNote = (text: string) => currentNote?.quick?.text === text;
  const isCustomNote = current?.kind === 'note' && !currentNote?.quick;

  const pickQuick = (text: string) => {
    setCustomNote(null);
    setDetail(isNote(text) ? currentNote!.detail : '');
    setDetailFor(text);
    // Saved straight away; the detail is optional.
    if (!isNote(text)) onPick(day, { kind: 'note', text }, { stay: true });
  };
  const DETAIL_HINTS: Record<string, string> = {
    Out: "Where? e.g. Liz's party",
    Takeaway: 'What? e.g. Thai',
    Leftovers: 'Of what? e.g. the lasagne',
  };

  return (
    <Sheet
      open
      onClose={onClose}
      className={searching ? 'searching' : ''}
      title={
        <span key={day} className="fade-in">
          {dayName(day)}
        </span>
      }
      subtitle={`${shortDate(day)} · ${planned} of 7 planned`}
      footer={
        <div className="sheet-footer-row">
          {current && (
            <button className="btn btn-quiet" onClick={() => pick(null)}>
              <X size={16} /> Clear day
            </button>
          )}
          <button className="btn btn-primary grow" onClick={onClose}>
            Done
          </button>
        </div>
      }
    >
      {!searching && (
        <>
      <div className="quick-notes">
        {QUICK_NOTES.map(({ text, icon: Icon }) => (
          <button key={text} className={`quick-note ${isNote(text) ? 'on' : ''}`} onClick={() => pickQuick(text)}>
            <Icon size={20} strokeWidth={1.75} />
            <span>{text}</span>
          </button>
        ))}
        <button
          className={`quick-note ${isCustomNote ? 'on' : ''}`}
          onClick={() => {
            setDetailFor(null);
            setCustomNote(current?.kind === 'note' && isCustomNote ? current.text : '');
          }}
        >
          <NOTE_ICON size={20} strokeWidth={1.75} />
          <span>{isCustomNote && current?.kind === 'note' ? current.text : 'Note'}</span>
        </button>
      </div>

      {detailFor && (
        <form
          className="inline-form"
          onSubmit={(e) => {
            e.preventDefault();
            pick({ kind: 'note', text: detail.trim() ? `${detailFor}: ${detail.trim()}` : detailFor });
          }}
        >
          <input
            autoFocus
            className="input"
            placeholder={DETAIL_HINTS[detailFor] ?? 'Add a detail'}
            value={detail}
            onChange={(e) => setDetail(e.target.value)}
            aria-label={`${detailFor}: what are you doing? (optional)`}
          />
          <button className="btn btn-primary" type="submit">
            {detail.trim() ? 'Save' : 'Next'}
          </button>
        </form>
      )}

      {customNote !== null && (
        <form
          className="inline-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (customNote.trim()) pick({ kind: 'note', text: customNote.trim() });
          }}
        >
          <input
            autoFocus
            className="input"
            placeholder="e.g. Liz's party"
            value={customNote}
            onChange={(e) => setCustomNote(e.target.value)}
          />
          <button className="btn btn-primary" type="submit" disabled={!customNote.trim()}>
            Save
          </button>
        </form>
      )}

        </>
      )}

      <div className="picker-search">
        <div className="search">
          <Search size={18} className="search-icon" />
          <input
            className="input"
            type="search"
            placeholder="Search, or type a new dinner"
            value={query}
            onFocus={() => setSearching(true)}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        {searching && (
          <button
            className="btn btn-quiet btn-sm"
            onClick={() => {
              setQuery('');
              setSearching(false);
            }}
          >
            Cancel
          </button>
        )}
      </div>

      <div className="filters">
        <button className={`filter ${!category ? 'on' : ''}`} onClick={() => setCategory(null)}>
          All
        </button>
        {USED_CATEGORIES.map((c) => (
          <button
            key={c}
            className={`filter ${catClass(c)} ${category === c ? 'on' : ''}`}
            onClick={() => setCategory(category === c ? null : c)}
          >
            <i className="marker marker-dot marker-sm" />
            {c}
          </button>
        ))}
      </div>

      <ul className="recipe-rows" onTouchMove={() => (document.activeElement as HTMLElement | null)?.blur()}>
        {filtered.map((r) => {
          const selected = current?.kind === 'recipe' && current.recipeId === r.id;
          const thisWeek = recentUse.thisWeek.has(r.id);
          const hint = thisWeek ? 'Already this week' : recentUse.lastWeek.has(r.id) ? 'Had last week' : null;
          return (
            <li key={r.id}>
              <button className={`recipe-row ${catClass(r.category)} ${selected ? 'selected' : ''}`} onClick={() => pick({ kind: 'recipe', recipeId: r.id })}>
                <span className="recipe-row-bar" />
                <span className="recipe-row-text">
                  <span className="recipe-row-name">{r.name}</span>
                  <span className="recipe-row-meta">
                    {recipeMeta(r)}
                    {hint && <span className={`hint ${thisWeek ? 'strong' : ''}`}> · {hint}</span>}
                  </span>
                </span>
                {selected && <Check size={20} className="recipe-row-check" />}
              </button>
            </li>
          );
        })}
        {query.trim() ? (
          <li>
            <button
              className="recipe-row new-recipe-row"
              onClick={() => {
                const name = query.trim();
                setQuery('');
                onNewRecipe(day, name.charAt(0).toUpperCase() + name.slice(1));
              }}
            >
              <Plus size={20} />
              <span className="recipe-row-text">
                <span className="recipe-row-name">Add “{query.trim()}”</span>
                <span className="recipe-row-meta">{FULL ? 'New recipe: you add the ingredients' : 'Add as a new meal'}</span>
              </span>
            </button>
          </li>
        ) : (
          filtered.length === 0 && <li className="empty">No recipes match.</li>
        )}
      </ul>
    </Sheet>
  );
}
