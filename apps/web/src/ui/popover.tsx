import { useEffect, useRef } from "react";
import type { ReactNode } from "react";

/**
 * A header button that opens a floating panel below it. The panel closes on
 * Escape or a click outside, and the caller controls whether it is open.
 */
export function Popover({
  trigger,
  triggerLabel,
  title,
  open,
  onOpenChange,
  className = "",
  children,
}: {
  trigger: ReactNode;
  triggerLabel?: string;
  title: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  className?: string;
  children: ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) onOpenChange(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") onOpenChange(false);
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open, onOpenChange]);
  return (
    <div className={["popover", className].join(" ")} ref={root}>
      <button
        type="button"
        className="popover-trigger"
        aria-expanded={open}
        aria-label={triggerLabel}
        onClick={() => onOpenChange(!open)}
      >
        {trigger}
      </button>
      {open && (
        <div className="popover-panel" role="region" aria-label={title}>
          {children}
        </div>
      )}
    </div>
  );
}
