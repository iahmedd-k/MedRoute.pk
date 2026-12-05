"use client";

import { useState } from "react";
import {
  StudyAiPanel,
  type StudyAiSelection,
} from "@/features/study-ai/components/study-ai-panel";
import type { LibraryItem } from "../model";
import { LibraryWorkspace } from "./library-workspace";

interface LibraryPageClientProps {
  planId: string | null;
  initialItems: LibraryItem[];
}

export function LibraryPageClient({ planId, initialItems }: LibraryPageClientProps) {
  const [selection, setSelection] = useState<StudyAiSelection | null>(null);

  return (
    <>
      <LibraryWorkspace
        planId={planId}
        initialItems={initialItems}
        onSelectForAi={(context) =>
          setSelection({
            ...context,
            nonce: Date.now(),
          })
        }
      />
      <div className="mt-8 border-t border-slate-100 pt-8">
        <StudyAiPanel key={selection?.nonce ?? "default"} planId={planId} selection={selection} />
      </div>
    </>
  );
}
