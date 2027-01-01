import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ErrorBoundary } from '../src/components/ErrorBoundary';

test('ErrorBoundary captures render errors and renders recovery card with Reset Planner', () => {
  const err = new Error('Simulated tab render crash');
  const errorState = ErrorBoundary.getDerivedStateFromError(err);
  assert.equal(errorState.hasError, true);
  assert.equal(errorState.error?.message, 'Simulated tab render crash');

  const boundary = new ErrorBoundary({ children: React.createElement('div', null, 'OK') });
  boundary.state = errorState;
  const html = renderToStaticMarkup(boundary.render() as React.ReactElement);
  assert.match(html, /Simulated tab render crash/);
  assert.match(html, /Reset Planner/);
});

test('ErrorBoundary.handleReset clears storage/URL state and restores Route Workbench', () => {
  let clearedStorage = false;
  let replacedPath = '';
  let resetCalled = false;

  const originalWindow = (globalThis as Record<string, unknown>).window;
  (globalThis as Record<string, unknown>).window = {
    localStorage: {
      clear: () => {
        clearedStorage = true;
      },
    },
    location: { search: '?origin=Bad&dest=Broken', pathname: '/' },
    history: {
      replaceState: (_data: unknown, _title: string, url: string) => {
        replacedPath = url;
      },
    },
  };

  try {
    const boundary = new ErrorBoundary({
      children: React.createElement('div', null, 'OK'),
      onReset: () => {
        resetCalled = true;
      },
    });
    boundary.state = { hasError: true, error: new Error('Corrupted state') };
    boundary.setState = ((partial: Partial<{ hasError: boolean; error?: Error }>) => {
      boundary.state = { ...boundary.state, ...partial };
    }) as typeof boundary.setState;

    boundary.handleReset();

    assert.equal(clearedStorage, true);
    assert.equal(replacedPath, '/');
    assert.equal(resetCalled, true);
    assert.equal(boundary.state.hasError, false);
    assert.equal(boundary.state.error, undefined);
  } finally {
    if (originalWindow === undefined) {
      delete (globalThis as Record<string, unknown>).window;
    } else {
      (globalThis as Record<string, unknown>).window = originalWindow;
    }
  }
});

test('ErrorBoundary clears error state when resetKey changes across tabs', () => {
  const boundary = new ErrorBoundary({
    children: React.createElement('div', null, 'OK'),
    resetKey: 2,
  });
  boundary.state = { hasError: true, error: new Error('Tab 1 error') };
  boundary.setState = ((partial: Partial<{ hasError: boolean; error?: Error }>) => {
    boundary.state = { ...boundary.state, ...partial };
  }) as typeof boundary.setState;

  boundary.componentDidUpdate({
    children: React.createElement('div', null, 'OK'),
    resetKey: 1,
  });

  assert.equal(boundary.state.hasError, false);
  assert.equal(boundary.state.error, undefined);
});
