import { Check, ChevronDown, Plus, Share, X } from 'lucide-react';
import { useState } from 'react';
import { SIMPLE_LIST } from '../lib/features';
import { newId, weekShopping } from '../lib/store';
import type { Ctx } from '../App';
import { SyncBadge } from '../components/SyncBadge';
import type { ExtraItem } from '../types';

/** Simple mode's shopping list: just the things she types in. One list that carries on week to week. */
export function SimpleList({ ctx }: { ctx: Ctx }) {
  const { state, dispatch, toast } = ctx;
  const [newItem, setNewItem] = useState('');
  const items = [...weekShopping(state, SIMPLE_LIST).extras].sort((a, b) => (a.at ?? 0) - (b.at ?? 0));
  const open = items.filter((e) => !e.checked);
  const done = items.filter((e) => e.checked);

  const add = (text: string) => {
    const t = text.trim();
    if (!t) return;
    const existing = items.find((e) => e.text.toLowerCase() === t.toLowerCase());
    dispatch([
      existing
        ? { t: 'extra', week: SIMPLE_LIST, item: { ...existing, checked: false } }
        : { t: 'extra', week: SIMPLE_LIST, item: { id: newId(), text: t, checked: false, at: Date.now() } },
      {
        t: 'history',
        list: [t, ...state.extrasHistory.filter((h) => h.toLowerCase() !== t.toLowerCase())].slice(0, 30),
      },
    ]);
    setNewItem('');
  };
  const toggle = (item: ExtraItem) => dispatch({ t: 'extra', week: SIMPLE_LIST, item: { ...item, checked: !item.checked } });
  const remove = (item: ExtraItem) => {
    dispatch({ t: 'extraDel', week: SIMPLE_LIST, id: item.id });
    toast(`${item.text} removed`, { label: 'Undo', run: () => dispatch({ t: 'extra', week: SIMPLE_LIST, item }) });
  };
  const clearDone = () => {
    dispatch(done.map((e) => ({ t: 'extraDel' as const, week: SIMPLE_LIST, id: e.id })));
    toast(`Cleared ${done.length} item${done.length === 1 ? '' : 's'}`, {
      label: 'Undo',
      run: () => dispatch(done.map((item) => ({ t: 'extra' as const, week: SIMPLE_LIST, item }))),
    });
  };

  // Things she's added before and isn't on the list right now.
  const suggestions = state.extrasHistory
    .filter((h) => !open.some((e) => e.text.toLowerCase() === h.toLowerCase()))
    .slice(0, 10);

  const share = async () => {
    const text = ['Shopping list', '', ...open.map((e) => `• ${e.text}`)].join('\n');
    try {
      if (navigator.share) {
        await navigator.share({ text });
        return;
      }
      await navigator.clipboard.writeText(text);
      toast('List copied, ready to paste');
    } catch (e) {
      if ((e as Error).name !== 'AbortError') toast("Couldn't share the list");
    }
  };

  return (
    <main className="screen">
      <header className="page-head">
        <div>
          <h1 className="title-lg">Shopping</h1>
          <SyncBadge status={ctx.syncStatus} />
          <p className="muted small">
            {items.length === 0 ? 'Nothing on the list yet' : open.length === 0 ? 'All done' : `${open.length} to buy`}
          </p>
        </div>
        {open.length > 0 && (
          <button className="icon-btn" onClick={share} aria-label="Share list">
            <Share size={20} />
          </button>
        )}
      </header>

      <form
        className="add-item"
        onSubmit={(e) => {
          e.preventDefault();
          add(newItem);
        }}
      >
        <Plus size={20} className="add-item-icon" />
        <input placeholder="Add an item" value={newItem} onChange={(e) => setNewItem(e.target.value)} aria-label="Add an item" />
        {newItem.trim() && (
          <button className="btn btn-primary btn-sm" type="submit">
            Add
          </button>
        )}
      </form>
      {suggestions.length > 0 && (
        <div className="filters">
          {suggestions.map((s) => (
            <button key={s} className="filter" onClick={() => add(s)}>
              <Plus size={14} /> {s}
            </button>
          ))}
        </div>
      )}

      {open.length > 0 && (
        <ul className="checklist">
          {open.map((e) => (
            <Row key={e.id} item={e} onToggle={toggle} onRemove={remove} />
          ))}
        </ul>
      )}

      {items.length > 0 && open.length === 0 && (
        <div className="all-done">
          <Check size={22} />
          <span>Everything's in the trolley</span>
        </div>
      )}

      {done.length > 0 && (
        <details className="completed" open={open.length === 0}>
          <summary>
            <span>Completed</span>
            <span className="count">{done.length}</span>
            <ChevronDown size={18} className="completed-chevron" />
          </summary>
          <ul className="checklist">
            {done.map((e) => (
              <Row key={e.id} item={e} onToggle={toggle} onRemove={remove} />
            ))}
          </ul>
        </details>
      )}

      {items.length === 0 && (
        <div className="empty-state">
          <p className="title">Your list is empty</p>
          <p className="muted">Type what you need above. Tap an item to tick it off.</p>
        </div>
      )}

      {done.length > 0 && (
        <div className="quiet-actions">
          <button className="link" onClick={clearDone}>
            Clear completed
          </button>
        </div>
      )}
    </main>
  );
}

function Row({ item, onToggle, onRemove }: { item: ExtraItem; onToggle: (i: ExtraItem) => void; onRemove: (i: ExtraItem) => void }) {
  return (
    <li className={item.checked ? 'done' : ''}>
      <button className="check-row" onClick={() => onToggle(item)}>
        <span className={`check-circle ${item.checked ? 'on' : ''}`}>{item.checked && <Check size={14} strokeWidth={3} />}</span>
        <span className="check-name">{item.text}</span>
      </button>
      <button className="icon-btn ghost" onClick={() => onRemove(item)} aria-label={`Remove ${item.text}`}>
        <X size={16} />
      </button>
    </li>
  );
}
