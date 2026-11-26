import { Suspense } from "react";
import type { Metadata } from "next";
import { RecipeSkeleton } from "@/components/skeletons";
import { AiRecipe } from "./ai-recipe";

export const metadata: Metadata = {
  title: "AI recipe",
  robots: { index: false },
};

export default function AiRecipePage({ params }: PageProps<"/recipe/ai/[slug]">) {
  return (
    <Suspense fallback={<RecipeSkeleton />}>
      {params.then(({ slug }) => (
        <AiRecipe slug={slug} />
      ))}
    </Suspense>
  );
}
