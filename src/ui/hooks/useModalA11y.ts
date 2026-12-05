/**
 * Shared Modal / Dialog Accessibility Hook (Review N1)
 *
 * Implements WAI-ARIA Dialog (Modal) keyboard contract:
 * - Moves focus into the dialog on mount (preferred element or first focusable control)
 * - Traps `Tab` / `Shift+Tab` inside the modal container
 * - Handles `Escape` via optional `onClose` callback
 * - Restores focus to the triggering element on unmount
 */

import { useEffect, useRef, type RefObject } from 'react';

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  const nodes = Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
  return nodes.filter((el) => {
    if (el.hasAttribute('disabled')) return false;
    if (el.getAttribute('aria-hidden') === 'true') return false;
    const style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden') return false;
    return true;
  });
}

export interface UseModalA11yOptions {
  /** Called when the user presses Escape inside the modal. Omit if non-dismissable. */
  onClose?: () => void;
  /** Optional ref to focus initially instead of the first focusable child. */
  initialFocusRef?: RefObject<HTMLElement | null>;
  /** Restore focus to previously active element on unmount (default: true). */
  restoreFocus?: boolean;
}

export function useModalA11y<T extends HTMLElement = HTMLDivElement>(
  options: UseModalA11yOptions = {},
): RefObject<T | null> {
  const containerRef = useRef<T | null>(null);
  const onCloseRef = useRef(options.onClose);
  onCloseRef.current = options.onClose;

  const initialFocusRef = options.initialFocusRef;
  const restoreFocus = options.restoreFocus !== false;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const previouslyFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    // Focus initial control inside modal on mount
    const preferred = initialFocusRef?.current;
    if (preferred && container.contains(preferred)) {
      preferred.focus();
    } else {
      const focusables = getFocusableElements(container);
      if (focusables.length > 0) {
        focusables[0].focus();
      } else {
        container.focus();
      }
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (onCloseRef.current) {
          event.preventDefault();
          event.stopPropagation();
          onCloseRef.current();
        }
        return;
      }

      if (event.key !== 'Tab') return;

      const focusables = getFocusableElements(container);
      if (focusables.length === 0) {
        event.preventDefault();
        container.focus();
        return;
      }

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement as HTMLElement | null;

      if (event.shiftKey) {
        if (!active || active === first || !container.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else {
        if (!active || active === last || !container.contains(active)) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown, true);

    return () => {
      document.removeEventListener('keydown', handleKeyDown, true);
      if (restoreFocus && previouslyFocused && previouslyFocused.isConnected) {
        previouslyFocused.focus();
      }
    };
  }, [initialFocusRef, restoreFocus]);

  return containerRef;
}
