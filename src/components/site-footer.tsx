export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-line">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-8 text-sm text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>
          Built by{" "}
          <a href="https://zubairchohan.vercel.app" className="font-medium text-ink underline-offset-4 hover:underline">
            Zubair Chohan
          </a>
          . Recipes from{" "}
          <a href="https://www.themealdb.com" className="underline-offset-4 hover:underline">
            TheMealDB
          </a>
          , AI by Google Gemini.
        </p>
        <p className="text-xs">AI-written recipes are marked. Always use your own judgement in the kitchen.</p>
      </div>
    </footer>
  );
}
