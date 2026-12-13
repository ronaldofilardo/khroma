import { useEffect, useRef, type RefObject } from 'react';

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
}

function handleFocusTrap(event: KeyboardEvent, container: HTMLElement): void {
  const focusables = getFocusableElements(container);
  if (focusables.length === 0) {
    event.preventDefault();
    container.focus();
    return;
  }
  const firstElement = focusables[0];
  const lastElement = focusables[focusables.length - 1];
  if (!firstElement || !lastElement) return;
  const active = document.activeElement;
  if (event.shiftKey && (active === firstElement || active === container)) {
    event.preventDefault();
    lastElement.focus();
    return;
  }
  if (!event.shiftKey && active === lastElement) {
    event.preventDefault();
    firstElement.focus();
  }
}

/**
 * Garante R-29: trava scroll do body, captura foco inicial, mantém focus trap
 * com Tab/Shift+Tab, fecha com Escape e devolve o foco ao disparador ao fechar.
 */
export function useModalA11y({
  isOpen,
  containerRef,
  onEscape,
}: {
  readonly isOpen: boolean;
  readonly containerRef: RefObject<HTMLElement | null>;
  readonly onEscape: () => void;
}): void {
  const onEscapeRef = useRef(onEscape);
  useEffect(() => {
    onEscapeRef.current = onEscape;
  }, [onEscape]);

  useEffect(() => {
    if (!isOpen) return;
    const container = containerRef.current;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    if (container) {
      const focusables = getFocusableElements(container);
      (focusables[0] ?? container).focus();
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onEscapeRef.current();
        return;
      }
      if (event.key === 'Tab' && container) {
        handleFocusTrap(event, container);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
      previousFocus?.focus();
    };
  }, [isOpen, containerRef]);
}
