import test from 'node:test';
import assert from 'node:assert/strict';
import React, { act } from 'react';
import { JSDOM } from 'jsdom';
import {
  SchedulesView,
  filterSchedules,
  getTripDirectionLabel,
  type ScheduleFilterState,
} from '../src/components/SchedulesView';
import { TripPlannerPanel } from '../src/components/TripPlannerPanel';
import type { ScheduleRow } from '../src/types/commute';

const defaults: ScheduleFilterState = {
  searchQuery: '',
  serviceFilter: 'All',
  trackFilter: 'All',
  directionFilter: 'All',
  crowdFilter: 'All',
};

const sampleSchedules: ScheduleRow[] = [
  {
    id: 't-fast',
    mode: 'Train',
    lineOrRoute: 'Fast Local · 1',
    trainType: 'Fast',
    scheduledDeparture: '08:45 AM',
    adjustedDeparture: '08:45 AM',
    durationMins: 45,
    adjustedDurationMins: 45,
    status: 'Available',
    statusNote: 'Scheduled service',
    platformOrFrequency: 'Platform 2',
  },
  {
    id: 't-slow',
    mode: 'Train',
    lineOrRoute: 'Slow Local · 2',
    trainType: 'Slow',
    scheduledDeparture: '12:30 PM',
    adjustedDeparture: '12:35 PM',
    durationMins: 50,
    adjustedDurationMins: 55,
    status: 'Delayed',
    statusNote: 'Minor delay expected',
    platformOrFrequency: 'Platform 1',
  },
  {
    id: 't-semi',
    mode: 'Train',
    lineOrRoute: 'Semi-Fast Special',
    scheduledDeparture: '06:00 PM',
    adjustedDeparture: '06:00 PM',
    durationMins: 48,
    adjustedDurationMins: 48,
    status: 'Available',
    statusNote: 'Evening service',
    platformOrFrequency: 'Platform 3',
  },
  {
    id: 'b-398',
    mode: 'BEST',
    lineOrRoute: '398 Ltd Fast Express',
    scheduledDeparture: '09:00 AM',
    adjustedDeparture: '09:00 AM',
    durationMins: 35,
    adjustedDurationMins: 35,
    status: 'Diverted',
    statusNote: 'Diverted via JVLR',
    serviceType: 'LIMITED',
    platformOrFrequency: 'Every 12 mins',
  },
];

async function mount<P extends object>(
  component: React.FC<P>,
  props: P,
) {
  const dom = new JSDOM('<!doctype html><div id="root"></div>', { pretendToBeVisual: true });
  const { window } = dom;
  Object.assign(globalThis, {
    window,
    document: window.document,
    Node: window.Node,
    IS_REACT_ACT_ENVIRONMENT: true,
  });
  const { createRoot } = await import('react-dom/client');
  const root = createRoot(window.document.getElementById('root')!);
  await act(async () => {
    root.render(React.createElement(component, props));
  });
  return {
    window,
    document: window.document,
    unmount: () => act(async () => root.unmount()),
  };
}

test('search matches service name, departure time, platform/frequency, and status case-insensitively', () => {
  assert.deepEqual(
    filterSchedules(sampleSchedules, { ...defaults, searchQuery: 'fast local' }, 'Bhandup', 'CSMT').map((r) => r.id),
    ['t-fast'],
  );
  assert.deepEqual(
    filterSchedules(sampleSchedules, { ...defaults, searchQuery: '12:35 pm' }, 'Bhandup', 'CSMT').map((r) => r.id),
    ['t-slow'],
  );
  assert.deepEqual(
    filterSchedules(sampleSchedules, { ...defaults, searchQuery: 'every 12 mins' }, 'Bhandup', 'CSMT').map((r) => r.id),
    ['b-398'],
  );
  assert.deepEqual(
    filterSchedules(sampleSchedules, { ...defaults, searchQuery: 'DIVERTED' }, 'Bhandup', 'CSMT').map((r) => r.id),
    ['b-398'],
  );
});

test('track filter prefers trainType, safely falls back to route name, and excludes BEST buses', () => {
  assert.deepEqual(
    filterSchedules(sampleSchedules, { ...defaults, trackFilter: 'Fast' }, 'Bhandup', 'CSMT').map((r) => r.id),
    ['t-fast'],
  );
  assert.deepEqual(
    filterSchedules(sampleSchedules, { ...defaults, trackFilter: 'Slow' }, 'Bhandup', 'CSMT').map((r) => r.id),
    ['t-slow'],
  );
});

test('direction filter maps unambiguous corridors to Up/Down and avoids guessing on ambiguous corridors', () => {
  assert.equal(getTripDirectionLabel('Bhandup', 'CSMT'), 'Up');
  assert.equal(getTripDirectionLabel('CSMT', 'Bhandup'), 'Down');
  assert.equal(getTripDirectionLabel('CSMT', 'Kurla'), null);

  assert.deepEqual(
    filterSchedules(sampleSchedules, { ...defaults, directionFilter: 'Up' }, 'Bhandup', 'CSMT').map((r) => r.id),
    ['t-fast', 't-slow', 't-semi'],
  );
  assert.deepEqual(
    filterSchedules(sampleSchedules, { ...defaults, directionFilter: 'Down' }, 'Bhandup', 'CSMT'),
    [],
  );
  assert.deepEqual(
    filterSchedules(sampleSchedules, { ...defaults, directionFilter: 'Down' }, 'CSMT', 'Bhandup').map((r) => r.id),
    ['t-fast', 't-slow', 't-semi'],
  );
  assert.deepEqual(
    filterSchedules(sampleSchedules, { ...defaults, directionFilter: 'Up' }, 'CSMT', 'Kurla'),
    [],
  );
});

test('crowd filter uses estimateCrowdComfort and combines cleanly with other filters', () => {
  assert.deepEqual(
    filterSchedules(sampleSchedules, { ...defaults, crowdFilter: 'High' }, 'Bhandup', 'CSMT').map((r) => r.id),
    ['t-fast'],
  );
  assert.deepEqual(
    filterSchedules(sampleSchedules, { ...defaults, crowdFilter: 'Low' }, 'Bhandup', 'CSMT').map((r) => r.id),
    ['t-slow'],
  );
  assert.deepEqual(
    filterSchedules(
      sampleSchedules,
      {
        searchQuery: 'platform',
        serviceFilter: 'Train',
        trackFilter: 'Slow',
        directionFilter: 'Up',
        crowdFilter: 'Low',
      },
      'Bhandup',
      'CSMT',
    ).map((r) => r.id),
    ['t-slow'],
  );
});

test('SchedulesView supports interactive filtering, Clear Filters, result count, and empty state', async () => {
  const selected: ScheduleRow[] = [];
  const { window, document, unmount } = await mount(SchedulesView, {
    schedules: sampleSchedules,
    origin: 'Bhandup',
    destination: 'CSMT',
    travelTime: '08:45 AM',
    onSelectSchedule: (row) => selected.push(row),
  });

  const getButton = (label: string) =>
    [...document.querySelectorAll('button')].find((b) => b.textContent?.trim() === label)!;

  assert.match(document.body.textContent!, /4 results/);
  assert.equal(getButton('Clear Filters').disabled, true);

  // Narrow with service + track + search filters
  await act(async () => { getButton('Suburban Trains').click(); });
  await act(async () => { getButton('Fast').click(); });
  assert.equal(getButton('Suburban Trains').getAttribute('aria-pressed'), 'true');
  assert.equal(getButton('Fast').getAttribute('aria-pressed'), 'true');
  assert.match(document.body.textContent!, /1 result/);
  assert.equal(getButton('Clear Filters').disabled, false);

  // Click service button inside row — invokes onSelectSchedule once (no double bubble)
  await act(async () => { getButton('Fast Local · 1').click(); });
  assert.equal(selected.length, 1);
  assert.equal(selected[0].id, 't-fast');

  // Search to zero results -> empty state
  const search = document.querySelector<HTMLInputElement>('#schedule-search')!;
  const valueSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')!.set!;
  await act(async () => {
    valueSetter.call(search, 'nonexistent-service');
    search.dispatchEvent(new window.Event('input', { bubbles: true }));
  });
  assert.match(document.body.textContent!, /0 results/);
  assert.match(document.body.textContent!, /No schedules match your current search and filters\./);

  // Clear Filters resets search and all filter groups including serviceFilter
  await act(async () => { getButton('Clear Filters').click(); });
  assert.equal(search.value, '');
  assert.equal(getButton('All Services').getAttribute('aria-pressed'), 'true');
  assert.equal(getButton('Clear Filters').disabled, true);
  assert.match(document.body.textContent!, /4 results/);

  await unmount();
});

test('TripPlannerPanel stays on Step 1 without requestedStep and jumps to Step 3 when explicitly requested', async () => {
  const noop = () => {};
  let handled = 0;

  const first = await mount(TripPlannerPanel, {
    origin: 'Bhandup',
    setOrigin: noop,
    destination: 'CSMT',
    setDestination: noop,
    onSwapStations: noop,
    travelTime: '08:45 AM',
    setTravelTime: noop,
    bufferMinutes: 30,
    setBufferMinutes: noop,
    modeFilter: 'All',
    setModeFilter: noop,
    schedules: sampleSchedules,
    selectedTrip: sampleSchedules[0],
    onSelectTrip: noop,
    onLockPlan: noop,
  });
  assert.match(first.document.body.textContent!, /Next: Choose Your Ride/);
  await first.unmount();

  const second = await mount(TripPlannerPanel, {
    origin: 'Bhandup',
    setOrigin: noop,
    destination: 'CSMT',
    setDestination: noop,
    onSwapStations: noop,
    travelTime: '08:45 AM',
    setTravelTime: noop,
    bufferMinutes: 30,
    setBufferMinutes: noop,
    modeFilter: 'All',
    setModeFilter: noop,
    schedules: sampleSchedules,
    selectedTrip: sampleSchedules[0],
    onSelectTrip: noop,
    onLockPlan: noop,
    requestedStep: { step: 3, nonce: 1 },
    onStepRequestHandled: () => { handled += 1; },
  });
  assert.match(second.document.body.textContent!, /Trip Plan Locked Successfully!/);
  assert.match(second.document.body.textContent!, /Fast Local · 1/);
  assert.equal(handled, 1);
  await second.unmount();
});

test('two consecutive schedule selections with cleared requests both open Step 3', async () => {
  const dom = new JSDOM('<!doctype html><div id="root"></div>', { pretendToBeVisual: true });
  const { window } = dom;
  Object.assign(globalThis, {
    window,
    document: window.document,
    Node: window.Node,
    IS_REACT_ACT_ENVIRONMENT: true,
  });
  const { createRoot } = await import('react-dom/client');
  const root = createRoot(window.document.getElementById('root')!);
  const noop = () => {};
  let handled = 0;

  const renderPanel = async (
    selectedTrip: ScheduleRow,
    requestedStep: { step: number; nonce: number } | null,
  ) => {
    await act(async () => {
      root.render(
        React.createElement(TripPlannerPanel, {
          origin: 'Bhandup',
          setOrigin: noop,
          destination: 'CSMT',
          setDestination: noop,
          onSwapStations: noop,
          travelTime: selectedTrip.adjustedDeparture,
          setTravelTime: noop,
          bufferMinutes: 30,
          setBufferMinutes: noop,
          modeFilter: 'All',
          setModeFilter: noop,
          schedules: sampleSchedules,
          selectedTrip,
          onSelectTrip: noop,
          onLockPlan: noop,
          requestedStep,
          onStepRequestHandled: () => { handled += 1; },
        }),
      );
    });
  };

  // First selection (nonce 1) opens Step 3, then request is cleared to null
  await renderPanel(sampleSchedules[0], { step: 3, nonce: 1 });
  assert.match(window.document.body.textContent!, /Trip Plan Locked Successfully!/);
  assert.match(window.document.body.textContent!, /Fast Local · 1/);
  assert.equal(handled, 1);
  await renderPanel(sampleSchedules[0], null);

  // User navigates back to Step 1 via Edit Trip Parameters
  const editButton = [...window.document.querySelectorAll('button')].find(
    (b) => b.textContent?.trim() === 'Edit Trip Parameters',
  )!;
  await act(async () => { editButton.click(); });
  assert.match(window.document.body.textContent!, /Next: Choose Your Ride/);

  // Second selection (nonce 2, not reused nonce 1) opens Step 3 with the new trip
  await renderPanel(sampleSchedules[1], { step: 3, nonce: 2 });
  assert.match(window.document.body.textContent!, /Trip Plan Locked Successfully!/);
  assert.match(window.document.body.textContent!, /Slow Local · 2/);
  assert.equal(handled, 2);

  await act(async () => root.unmount());
});
