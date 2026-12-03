import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";
import { Brand, ButtonLink } from "./primitives";
import { ThemeSwitch } from "./theme-switch";

/** Header for secondary pages: a way back to the app, the brand, extras. */
export function PageHeader({ end }: { end?: ReactNode }) {
  return (
    <header className="app-header">
      <div className="app-header-inner">
        <ButtonLink href="/" variant="ghost" className="back-link">
          <ArrowLeft aria-hidden="true" />
          Back to PhoneBridge
        </ButtonLink>
        <span className="page-header-brand" aria-hidden="true">
          <Brand />
        </span>
        <div className="app-header-end">
          {end}
          <ThemeSwitch />
        </div>
      </div>
    </header>
  );
}
