import test from 'node:test';
import assert from 'node:assert/strict';
import { registerOutsideClick } from '../src/hooks/useOutsideClick';

function createMockDocument() {
  const listeners = new Map<string, Array<{ fn: EventListener; capture: boolean }>>();
  return {
    addEventListener(type: string, fn: EventListenerOrEventListenerObject, options?: boolean | AddEventListenerOptions) {
      const capture = typeof options === 'boolean' ? options : Boolean(options?.capture);
      const list = listeners.get(type) ?? [];
      list.push({ fn: fn as EventListener, capture });
      listeners.set(type, list);
    },
    removeEventListener(type: string, fn: EventListenerOrEventListenerObject, options?: boolean | EventListenerOptions) {
      const capture = typeof options === 'boolean' ? options : Boolean(options?.capture);
      const list = listeners.get(type) ?? [];
      listeners.set(
        type,
        list.filter((entry) => entry.fn !== fn || entry.capture !== capture)
      );
    },
    dispatch(type: string, target: EventTarget | null) {
      const list = listeners.get(type) ?? [];
      for (const entry of [...list]) {
        entry.fn({ target } as unknown as Event);
      }
    },
    listenerCount(type: string) {
      return (listeners.get(type) ?? []).length;
    },
    hasCaptureListener(type: string) {
      return (listeners.get(type) ?? []).some((entry) => entry.capture);
    },
  };
}

test('registerOutsideClick closes on outside pointerdown using capture phase', () => {
  const doc = createMockDocument();
  const insideNode = {} as EventTarget;
  const outsideNode = {} as EventTarget;
  let calls = 0;

  const cleanup = registerOutsideClick(
    doc,
    () => ({ contains: (target) => target === insideNode }),
    () => {
      calls += 1;
    }
  );

  assert.equal(doc.hasCaptureListener('pointerdown'), true);

  // Clicking inside does not trigger dismissal.
  doc.dispatch('pointerdown', insideNode);
  assert.equal(calls, 0);

  // Clicking outside triggers dismissal.
  doc.dispatch('pointerdown', outsideNode);
  assert.equal(calls, 1);

  // Cleanup removes the listener.
  cleanup();
  assert.equal(doc.listenerCount('pointerdown'), 0);
  doc.dispatch('pointerdown', outsideNode);
  assert.equal(calls, 1);
});

test('independent origin and destination listeners dismiss only the other dropdown', () => {
  const doc = createMockDocument();
  const originNode = {} as EventTarget;
  const destNode = {} as EventTarget;
  let originClosed = 0;
  let destClosed = 0;

  const stopOrigin = registerOutsideClick(
    doc,
    () => ({ contains: (t) => t === originNode }),
    () => {
      originClosed += 1;
    }
  );
  const stopDest = registerOutsideClick(
    doc,
    () => ({ contains: (t) => t === destNode }),
    () => {
      destClosed += 1;
    }
  );

  // Interacting with destination closes origin, not destination.
  doc.dispatch('pointerdown', destNode);
  assert.equal(originClosed, 1);
  assert.equal(destClosed, 0);

  // Interacting with origin closes destination, not origin.
  doc.dispatch('pointerdown', originNode);
  assert.equal(originClosed, 1);
  assert.equal(destClosed, 1);

  stopOrigin();
  stopDest();
  assert.equal(doc.listenerCount('pointerdown'), 0);
});

test('registerOutsideClick safely ignores events when ref element is null', () => {
  const doc = createMockDocument();
  let calls = 0;

  const cleanup = registerOutsideClick(doc, () => null, () => {
    calls += 1;
  });

  doc.dispatch('pointerdown', {} as EventTarget);
  assert.equal(calls, 0);

  cleanup();
  assert.equal(doc.listenerCount('pointerdown'), 0);
});
