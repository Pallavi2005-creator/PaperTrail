import { FileCheck2 } from 'lucide-react';
import type { ReactNode } from 'react';

/** The coloured bar at the top of every page. `children` is the menu, if the page has one. */
export function Header({ brand, children }: { brand: ReactNode; children?: ReactNode }) {
  return (
    <header className="sticky top-0 z-40 bg-primary text-primary-foreground shadow-md">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-8 gap-y-2 px-4 py-3 sm:px-6">
        {brand}
        {children}
      </div>
    </header>
  );
}

export function Brand() {
  return (
    <span className="flex items-center gap-2 text-lg font-semibold tracking-tight">
      <span className="grid size-8 place-items-center rounded-lg bg-white text-primary">
        <FileCheck2 className="size-5" aria-hidden />
      </span>
      PaperTrail
    </span>
  );
}
