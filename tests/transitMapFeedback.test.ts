import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { TransitMapView } from '../src/components/TransitMapView';

function renderMap(): string {
  return renderToStaticMarkup(
    React.createElement(TransitMapView, {
      origin: 'Bhandup',
      setOrigin: () => {},
      destination: 'CSMT',
      setDestination: () => {},
      mapAlerts: [],
      timeShifts: [],
    }),
  );
}

test('TransitMapView exposes aria-pressed on corridor buttons and hides toast on initial mount', () => {
  const html = renderMap();

  assert.equal((html.match(/aria-pressed="true"/g) ?? []).length, 5);
  assert.ok(html.includes('role="status"'));
  assert.ok(html.includes('aria-live="polite"'));
  assert.ok(html.includes('aria-atomic="true"'));
  assert.ok(!html.includes('corridor enabled.'));
  assert.ok(!html.includes('corridor disabled.'));
  assert.ok(!html.includes('Dismiss corridor notification'));
});
