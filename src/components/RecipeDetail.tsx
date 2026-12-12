import { Clock, ExternalLink, Pencil, Users } from 'lucide-react';
import { RECIPES_BY_ID } from '../data/recipes';
import type { Recipe } from '../types';
import { formatQty } from '../lib/shopping';
import { formatMinutes } from '../lib/plan';
import { catClass } from './Marker';
import { RecipeThumb } from './RecipeThumb';
import { Sheet } from './Sheet';

export function RecipeDetail({
  recipeId,
  onClose,
  onEdit,
}: {
  recipeId: string | null;
  onClose: () => void;
  /** Leave out to make the sheet read-only (simple mode). */
  onEdit?: (recipe: Recipe) => void;
}) {
  const recipe = recipeId ? RECIPES_BY_ID[recipeId] : null;
  if (!recipe) return null;

  return (
    <Sheet
      open
      onClose={onClose}
      className={`recipe-sheet ${catClass(recipe.category)}`}
      kicker={
        <>
          <i className="marker marker-dot marker-sm" /> {recipe.category}
        </>
      }
      title={recipe.name}
      footer={
        onEdit && (
          <button className="btn btn-quiet btn-block" onClick={() => onEdit(recipe)}>
            <Pencil size={16} /> Edit name, ingredients or method
          </button>
        )
      }
    >
      {recipe.image && <RecipeThumb recipe={recipe} size="hero" />}

      <div className="recipe-facts">
        {recipe.minutes && (
          <span>
            <Clock size={16} /> {formatMinutes(recipe.minutes)}
          </span>
        )}
        {recipe.serves && (
          <span>
            <Users size={16} /> Serves {recipe.serves}
          </span>
        )}
        {recipe.ingredients.length > 0 && <span className="muted">{recipe.ingredients.length} ingredients</span>}
      </div>

      {!onEdit && recipe.ingredients.length === 0 && !recipe.method?.length && (
        <p className="muted">No recipe saved for this one, just the name.</p>
      )}

      {(onEdit || recipe.ingredients.length > 0) && (
      <section>
        <div className="section-head">
          <h3 className="section-label">Ingredients</h3>
          {onEdit && (
            <button className="link" onClick={() => onEdit(recipe)}>
              Edit
            </button>
          )}
        </div>
        {onEdit && recipe.ingredients.length === 0 && (
          <p className="muted">
            No ingredients yet, so nothing goes on the shopping list.{' '}
            <button className="link inline" onClick={() => onEdit(recipe)}>
              Add some
            </button>
          </p>
        )}
        {/* What to buy first, then the cupboard staples under their own label (they were just greyed out before). */}
        <ul className="ingredients">
          {recipe.ingredients
            .filter((i) => !i.staple)
            .map((i) => (
              <li key={i.name}>
                <span className="ingredients-qty">{formatQty(i)}</span>
                <span>{i.name}</span>
              </li>
            ))}
        </ul>
        {recipe.ingredients.some((i) => i.staple) && (
          <>
            <p className="ingredients-sub">Usually in the cupboard</p>
            <ul className="ingredients">
              {recipe.ingredients
                .filter((i) => i.staple)
                .map((i) => (
                  <li key={i.name} className="staple">
                    <span className="ingredients-qty">{formatQty(i)}</span>
                    <span>{i.name}</span>
                  </li>
                ))}
            </ul>
          </>
        )}
      </section>
      )}

      {recipe.method && recipe.method.length > 0 && (
        <section>
          <h3 className="section-label">Method</h3>
          <ol className="method">
            {recipe.method.map((step, n) => (
              <li key={n}>
                <span className="method-num">{n + 1}</span>
                <p>{step}</p>
              </li>
            ))}
          </ol>
        </section>
      )}
      {recipe.notes && <p className="muted">{recipe.notes}</p>}

      {recipe.source && (
        <p className="recipe-source">
          {recipe.source.url ? (
            <a href={recipe.source.url} target="_blank" rel="noreferrer">
              View the original on {recipe.source.name} <ExternalLink size={14} />
            </a>
          ) : (
            <>From {recipe.source.name}</>
          )}
          {recipe.author && <span className="muted"> · by {recipe.author}</span>}
        </p>
      )}
    </Sheet>
  );
}
