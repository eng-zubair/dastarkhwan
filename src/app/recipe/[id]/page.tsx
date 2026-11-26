import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RecipeView } from "@/components/recipe-view";
import { RecipeSkeleton } from "@/components/skeletons";
import { getRecipe } from "@/lib/mealdb";

export async function generateMetadata({ params }: PageProps<"/recipe/[id]">): Promise<Metadata> {
  const { id } = await params;
  const recipe = await getRecipe(id);
  if (!recipe) return { title: "Recipe not found" };
  return {
    title: recipe.title,
    description: `${recipe.title}: ${recipe.area ?? ""} ${recipe.category ?? ""} recipe with ${recipe.ingredients.length} ingredients and step-by-step cooking mode.`.replace(/\s+/g, " "),
    openGraph: recipe.image ? { images: [recipe.image] } : undefined,
  };
}

export default function RecipePage({ params }: PageProps<"/recipe/[id]">) {
  return (
    <Suspense fallback={<RecipeSkeleton />}>
      {params.then(({ id }) => (
        <RecipeContent id={id} />
      ))}
    </Suspense>
  );
}

async function RecipeContent({ id }: { id: string }) {
  const recipe = await getRecipe(id);
  if (!recipe) notFound();
  return <RecipeView recipe={recipe} />;
}
