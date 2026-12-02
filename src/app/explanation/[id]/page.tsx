"use client";

// A saved explanation, opened from the dashboard.

import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense } from "react";
import Workspace from "@/components/Workspace";
import { useHistory, useHydrated } from "@/lib/storage";

export default function ExplanationPage() {
  // useParams reads the URL, which Next.js requires inside Suspense.
  return (
    <Suspense>
      <SavedExplanation />
    </Suspense>
  );
}

function SavedExplanation() {
  const { id } = useParams<{ id: string }>();
  const history = useHistory();
  const hydrated = useHydrated();

  if (!hydrated) return null;

  const item = history.find((h) => h.id === id);
  if (!item) {
    return (
      <div className="py-16 text-center">
        <p className="text-muted">This explanation isn&apos;t saved in this browser.</p>
        <Link href="/dashboard" className="mt-3 inline-block text-accent underline">
          Back to dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Link href="/dashboard" className="text-sm text-muted hover:text-ink">
        ← Dashboard
      </Link>
      <Workspace key={item.id} item={item} />
    </div>
  );
}
