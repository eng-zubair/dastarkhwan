import type { Metadata } from "next";
import { SavedList } from "./saved-list";

export const metadata: Metadata = {
  title: "Saved recipes",
};

export default function SavedPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-10 sm:px-6">
      <h1 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">Saved recipes</h1>
      <p className="mt-2 text-muted">Your personal recipe box, kept on this device.</p>
      <div className="mt-8">
        <SavedList />
      </div>
    </div>
  );
}
