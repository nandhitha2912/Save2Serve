"use client";
import { useState, useEffect } from "react";
import { IconChefHat, IconExternalLink } from "@tabler/icons-react";
import "./recipe-suggestions.css";

interface Recipe {
  id: number;
  title: string;
  image: string;
  missedIngredientCount: number;
  usedIngredientCount: number;
  sourceUrl: string;
}

interface RecipeSuggestionsProps {
  ingredients: string[];
}

export default function RecipeSuggestions({ ingredients }: RecipeSuggestionsProps) {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  useEffect(() => {
    const fetchRecipes = async () => {
      if (ingredients.length === 0) return;
      
      setLoading(true);
      setError(null);
      
      try {
        const ingredientString = ingredients.join(',');
        const response = await fetch(`/api/recipes?ingredients=${encodeURIComponent(ingredientString)}`);
        
        if (!response.ok) {
          
          try {
            const errorData = await response.json();
            const msg = errorData?.error || errorData?.message || `API error: ${response.status}`;
            console.warn('RecipeSuggestions: external API error:', msg);
          } catch (parseErr) {
            const text = await response.text().catch(() => null);
            console.warn('RecipeSuggestions: external API error:', text || `API error: ${response.status}`);
          }

          const mock = [
            {
              id: 1,
              title: "Pasta with Garlic and Olive Oil",
              image: "https://spoonacular.com/recipeImages/654959-312x231.jpg",
              missedIngredientCount: 2,
              usedIngredientCount: 1,
              sourceUrl: "https://spoonacular.com/pasta-with-garlic-and-olive-oil-654959"
            },
            {
              id: 2,
              title: "Quick Vegetable Stir-Fry",
              image: "https://spoonacular.com/recipeImages/661259-312x231.jpg",
              missedIngredientCount: 1,
              usedIngredientCount: 2,
              sourceUrl: "https://spoonacular.com/quick-vegetable-stir-fry-661259"
            },
            {
              id: 3,
              title: "Simple Fruit Salad",
              image: "https://spoonacular.com/recipeImages/715523-312x231.jpg",
              missedIngredientCount: 0,
              usedIngredientCount: 3,
              sourceUrl: "https://spoonacular.com/simple-fruit-salad-715523"
            }
          ];

          setRecipes(mock);
          setError('Recipe service unavailable — showing local suggestions');
          setLoading(false);
          return;
        }

        
        let data: any = [];
        try {
          data = await response.json();
        } catch (parseErr) {
          console.warn('RecipeSuggestions: failed to parse JSON response, falling back to empty array', parseErr);
          data = [];
        }
        
        if (data.length === 0) {
          console.warn("No recipes found or API key not configured. Using mock data.");
          setRecipes([
            {
              id: 1,
              title: "Pasta with Garlic and Olive Oil",
              image: "https://spoonacular.com/recipeImages/654959-312x231.jpg",
              missedIngredientCount: 2,
              usedIngredientCount: 1,
              sourceUrl: "https://spoonacular.com/pasta-with-garlic-and-olive-oil-654959"
            },
            {
              id: 2,
              title: "Quick Vegetable Stir-Fry",
              image: "https://spoonacular.com/recipeImages/661259-312x231.jpg",
              missedIngredientCount: 1,
              usedIngredientCount: 2,
              sourceUrl: "https://spoonacular.com/quick-vegetable-stir-fry-661259"
            },
            {
              id: 3,
              title: "Simple Fruit Salad",
              image: "https://spoonacular.com/recipeImages/715523-312x231.jpg",
              missedIngredientCount: 0,
              usedIngredientCount: 3,
              sourceUrl: "https://spoonacular.com/simple-fruit-salad-715523"
            }
          ]);
        } else {
          setRecipes(data);
        }
      } catch (err) {
        console.error("Error fetching recipes:", err);
        setRecipes([
          {
            id: 1,
            title: "Pasta with Garlic and Olive Oil",
            image: "https://spoonacular.com/recipeImages/654959-312x231.jpg",
            missedIngredientCount: 2,
            usedIngredientCount: 1,
            sourceUrl: "https://spoonacular.com/pasta-with-garlic-and-olive-oil-654959"
          },
          {
            id: 2,
            title: "Quick Vegetable Stir-Fry",
            image: "https://spoonacular.com/recipeImages/661259-312x231.jpg",
            missedIngredientCount: 1,
            usedIngredientCount: 2,
            sourceUrl: "https://spoonacular.com/quick-vegetable-stir-fry-661259"
          },
          {
            id: 3,
            title: "Simple Fruit Salad",
            image: "https://spoonacular.com/recipeImages/715523-312x231.jpg",
            missedIngredientCount: 0,
            usedIngredientCount: 3,
            sourceUrl: "https://spoonacular.com/simple-fruit-salad-715523"
          }
        ]);
        setError(null); 
      } finally {
        setLoading(false);
      }
    };
    
    fetchRecipes();
  }, [ingredients]);
  
  if (loading) {
    return (
      <div className="rs-container rs-loading">
        <div className="rs-skeleton-line rs-skeleton-title"></div>
        <div className="rs-skeleton-grid">
          {[1, 2, 3].map((i) => (
            <div key={i} className="rs-card rs-skeleton-card">
              <div className="rs-skeleton-image"></div>
              <div className="rs-card-body">
                <div className="rs-skeleton-line rs-skeleton-short"></div>
                <div className="rs-skeleton-line rs-skeleton-medium"></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }
  
  if (error) {
    return (
      <div className="rs-container">
        <p className="rs-error">{error}</p>
      </div>
    );
  }
  
  if (recipes.length === 0) {
    return null;
  }
  
  return (
    <div className="rs-container">
      <div className="rs-header">
        <IconChefHat size={24} className="rs-icon" />
        <h3 className="rs-title">Recipe Suggestions</h3>
      </div>

      <div className="rs-grid">
        {recipes.map((recipe) => (
          <div key={recipe.id} className="rs-card">
            {recipe.image && (
              <div className="rs-image">
                <img src={recipe.image} alt={recipe.title} className="rs-image-img" />
              </div>
            )}

            <div className="rs-card-body">
              <h4 className="rs-card-title">{recipe.title}</h4>
              <div className="rs-card-meta">
                <div className="rs-ingredients">
                  <span className="rs-used">{recipe.usedIngredientCount}</span> of your ingredients
                </div>
                <a href={recipe.sourceUrl} target="_blank" rel="noopener noreferrer" className="rs-link">
                  View Recipe
                  <IconExternalLink size={14} />
                </a>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}