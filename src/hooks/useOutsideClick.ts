/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { RefObject, useEffect, useRef } from 'react';

export interface NodeContainsLike {
  contains: (target: Node | null) => boolean;
}

/**
 * Registers a capture-phase pointerdown listener on `document` and invokes
 * `handler` whenever the interaction target is outside `ref.current`.
 * Returns a cleanup function to remove the listener.
 */
export function registerOutsideClick(
  doc: Pick<Document, 'addEventListener' | 'removeEventListener'>,
  getElement: () => NodeContainsLike | null,
  handler: (event: Event) => void
): () => void {
  const listener = (event: Event) => {
    const el = getElement();
    if (!el) return;
    if (el.contains(event.target as Node)) return;
    handler(event);
  };

  // Capture phase ensures outside clicks still dismiss even if another widget
  // stops propagation on pointerdown.
  doc.addEventListener('pointerdown', listener, true);
  return () => {
    doc.removeEventListener('pointerdown', listener, true);
  };
}

/**
 * Calls `onOutsideClick` when a pointerdown event occurs outside `ref`.
 * Uses a ref for the callback so event listeners are not re-subscribed on every render.
 */
export function useOutsideClick<T extends HTMLElement = HTMLElement>(
  ref: RefObject<T | null>,
  onOutsideClick: (event: Event) => void,
  enabled = true
): void {
  const callbackRef = useRef(onOutsideClick);
  callbackRef.current = onOutsideClick;

  useEffect(() => {
    if (!enabled || typeof document === 'undefined') return;
    return registerOutsideClick(
      document,
      () => ref.current,
      (event) => callbackRef.current(event)
    );
  }, [ref, enabled]);
}
