import { useEffect, useRef, type ReactNode, type RefObject } from "react";

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(",");

const overlayStack: symbol[] = [];

interface OverlayProps {
  active: boolean;
  children: ReactNode;
  background?: ReactNode;
  onEscape?: () => void;
  initialFocusRef?: RefObject<HTMLElement | null>;
  label: string;
}

export function Overlay({
  active,
  children,
  background,
  onEscape,
  initialFocusRef,
  label,
}: OverlayProps) {
  const contentRef = useRef<HTMLDivElement>(null);
  const overlayId = useRef<symbol>(Symbol());
  const onEscapeRef = useRef(onEscape);

  useEffect(() => {
    onEscapeRef.current = onEscape;
  }, [onEscape]);

  useEffect(() => {
    if (!active) return;

    overlayStack.push(overlayId.current);
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const content = contentRef.current;
    const target =
      initialFocusRef?.current ??
      content?.querySelector<HTMLElement>(FOCUSABLE_SELECTOR) ??
      content;
    target?.focus?.();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (overlayStack[overlayStack.length - 1] !== overlayId.current) return;

      if (event.key === "Escape") {
        event.stopPropagation();
        event.stopImmediatePropagation();
        onEscapeRef.current?.();
        return;
      }
      if (event.key !== "Tab" || !content) return;

      const focusable = Array.from(
        content.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
      ).filter(
        (element) =>
          element.offsetParent !== null || element === document.activeElement,
      );

      if (focusable.length === 0) {
        event.preventDefault();
        content.focus();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      const index = overlayStack.indexOf(overlayId.current);
      if (index >= 0) overlayStack.splice(index, 1);
      previouslyFocused?.focus?.();
    };
  }, [active, initialFocusRef]);

  if (!active) return null;

  return (
    <div className="overlay-layer" role="presentation">
      <div className="overlay-shade" aria-hidden="true" />
      {background}
      <div
        ref={contentRef}
        className="overlay-content"
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
      >
        {children}
      </div>
    </div>
  );
}
