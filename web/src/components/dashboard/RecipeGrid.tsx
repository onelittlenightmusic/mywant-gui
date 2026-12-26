import React, { useMemo, useEffect } from 'react';
import { GenericRecipe } from '@/types/recipe';
import { RecipeCard } from './RecipeCard';
import { CardGrid, EmptyCards } from '@/components/common/CardGrid';
import { useStable } from '@/hooks/useStable';

interface RecipeGridProps {
  recipes: GenericRecipe[];
  loading: boolean;
  searchQuery?: string;
  selectedRecipe?: GenericRecipe | null;
  onViewRecipe: (recipe: GenericRecipe) => void;
  onEditRecipe: (recipe: GenericRecipe) => void;
  onDeleteRecipe: (recipe: GenericRecipe) => void;
  onDeployRecipe?: (recipe: GenericRecipe) => Promise<void>;
  onDeployRecipeExample?: (recipe: GenericRecipe) => Promise<void>;
  /** Downloads the recipe YAML — a card overlay action. */
  onDownloadRecipe?: (recipe: GenericRecipe) => void;
  onGetFilteredRecipes?: (recipes: GenericRecipe[]) => void;
  /** Forwarded to the grid div so the parent can detect column count via useGridCols. */
  gridRef?: React.RefObject<HTMLDivElement | null>;
}

export const RecipeGrid: React.FC<RecipeGridProps> = ({
  recipes,
  loading,
  searchQuery = '',
  selectedRecipe,
  onViewRecipe,
  onEditRecipe,
  onDeleteRecipe,
  onDeployRecipe,
  onDeployRecipeExample,
  onDownloadRecipe,
  onGetFilteredRecipes,
  gridRef,
}) => {
  const filteredRecipes = useMemo(() => {
    return recipes.filter(recipe => {
      // Search filter
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const recipeName = recipe.recipe.metadata.name || '';
        const description = recipe.recipe.metadata.description || '';
        const customType = recipe.recipe.metadata.custom_type || '';

        const matchesSearch =
          recipeName.toLowerCase().includes(query) ||
          description.toLowerCase().includes(query) ||
          customType.toLowerCase().includes(query);

        if (!matchesSearch) return false;
      }

      return true;
    }).sort((a, b) => {
      // Sort by name to ensure consistent ordering
      const nameA = a.recipe.metadata.name || '';
      const nameB = b.recipe.metadata.name || '';
      return nameA.localeCompare(nameB);
    });
  }, [recipes, searchQuery]);

  // Notify parent of filtered recipes for keyboard navigation
  useEffect(() => {
    onGetFilteredRecipes?.(filteredRecipes);
  }, [filteredRecipes, onGetFilteredRecipes]);

  const name = (r: GenericRecipe) => r.recipe.metadata.name || 'Unnamed Recipe';
  // Stable, so each card keeps its memo (CardGrid deps).
  const s_onDeleteRecipe = useStable(onDeleteRecipe);
  const s_onDeployRecipe = useStable(onDeployRecipe);
  const s_onDeployRecipeExample = useStable(onDeployRecipeExample);
  const s_onDownloadRecipe = useStable(onDownloadRecipe);
  const s_onEditRecipe = useStable(onEditRecipe);
  const s_onViewRecipe = useStable(onViewRecipe);
  return (
    <CardGrid
      items={filteredRecipes}
      idOf={name}
      selectedId={selectedRecipe ? name(selectedRecipe) : null}
      gridRef={gridRef}
      loading={loading}
      loadingText="Loading recipes..."
      empty={recipes.length === 0
        ? <EmptyCards title="No recipes yet" hint="Get started by creating your first recipe." />
        : <EmptyCards kind="nomatch" title="No matches found" hint="No recipes match your current search criteria." />}
      itemProps={r => ({ 'data-recipe-custom-type': r.recipe.metadata.custom_type })}
      render={(recipe, selected) => (
        <RecipeCard
          recipe={recipe}
          selected={selected}
          onView={s_onViewRecipe}
          onEdit={s_onEditRecipe}
          onDelete={s_onDeleteRecipe}
          onDeploy={s_onDeployRecipe}
          onDeployExample={s_onDeployRecipeExample}
          onDownload={s_onDownloadRecipe}
        />
      )}
      deps={[]}
    />
  );
};