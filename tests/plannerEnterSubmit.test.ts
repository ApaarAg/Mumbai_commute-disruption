import test from 'node:test';
import assert from 'node:assert/strict';
import React, { act } from 'react';
import { JSDOM } from 'jsdom';
import { TripPlannerPanel } from '../src/components/TripPlannerPanel';

async function mountPlanner() {
  const dom = new JSDOM('<!doctype html><div id="root"></div>', { pretendToBeVisual: true });
  const { window } = dom;
  Object.assign(globalThis, { window, document: window.document, Node: window.Node, IS_REACT_ACT_ENVIRONMENT: true });
  const { createRoot } = await import('react-dom/client');
  const root = createRoot(window.document.getElementById('root')!);
  const noop = () => {};
  await act(async () => {
    root.render(React.createElement(TripPlannerPanel, {
      origin: 'Bhandup', setOrigin: noop, destination: 'CSMT', setDestination: noop, onSwapStations: noop,
      travelTime: '12:30 PM', setTravelTime: noop, bufferMinutes: 30, setBufferMinutes: noop,
      modeFilter: 'All', setModeFilter: noop, schedules: [], selectedTrip: null, onSelectTrip: noop, onLockPlan: noop,
    }));
  });
  const input = window.document.querySelector<HTMLInputElement>('#trip-origin')!;
  const pressEnter = async () => {
    const event = new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
    await act(async () => { input.dispatchEvent(event); });
    return event;
  };
  return { window, input, pressEnter, unmount: () => act(async () => root.unmount()) };
}

test('Enter with the dropdown open selects a station and blocks form submission', async () => {
  const { input, pressEnter, unmount } = await mountPlanner();
  await act(async () => { input.focus(); });
  assert.equal(input.getAttribute('aria-expanded'), 'true');

  const event = await pressEnter();

  assert.equal(event.defaultPrevented, true);
  assert.equal(input.getAttribute('aria-expanded'), 'false');
  await unmount();
});

test('Enter with the dropdown closed is left to the form, which advances the planner', async () => {
  const { window, input, pressEnter, unmount } = await mountPlanner();

  const event = await pressEnter();
  assert.equal(event.defaultPrevented, false);

  // jsdom has no implicit submission, so submit the form the way the browser would.
  const form = input.form!;
  const submitButton = window.document.querySelector<HTMLButtonElement>('button[form="trip-planner-form"]')!;
  assert.equal(submitButton.type, 'submit');
  await act(async () => { form.requestSubmit(submitButton); });

  assert.match(window.document.body.textContent!, /Select candidate departure/);
  await unmount();
});
