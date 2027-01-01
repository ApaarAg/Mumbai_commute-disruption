import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { SchedulesView } from '../src/components/SchedulesView';
import { analyzeCommuteLocal } from '../src/services/commuteAnalyzer';
import { formatCount } from '../src/utils/formatCount';

const base = {
  origin: 'Bhandup',
  destination: 'CSMT',
  departure_time: '12:30',
  buffer_minutes: 30,
  mode: 'All' as const,
};
const block = 'Central Line mega-block between Matunga and Mulund from 11:05 AM to 3:55 PM.';
const delay = 'Central Line delay between Dadar and Kurla from 12:00 PM to 2:00 PM.';

test('formatCount uses the singular form only for exactly one', () => {
  assert.equal(formatCount(0, 'disruption', 'disruptions'), '0 disruptions');
  assert.equal(formatCount(1, 'disruption', 'disruptions'), '1 disruption');
  assert.equal(formatCount(2, 'disruption', 'disruptions'), '2 disruptions');
  assert.equal(formatCount(1, 'min', 'mins'), '1 min');
});

test('the verdict explanation agrees with the number of matched advisories', () => {
  const one = analyzeCommuteLocal({ ...base, advisories_text: block });
  assert.equal(one.matchedCount, 1);
  assert.match(one.explanation, /^1 advisory matches the route/);

  const two = analyzeCommuteLocal({ ...base, advisories_text: `${block}\n\n${delay}` });
  assert.equal(two.matchedCount, 2);
  assert.match(two.explanation, /^2 advisories match the route/);
});

test('the schedule status announces a single row in the singular', () => {
  const { schedules } = analyzeCommuteLocal({ ...base, advisories_text: block });
  const render = (rows: typeof schedules) =>
    renderToStaticMarkup(
      React.createElement(SchedulesView, {
        schedules: rows,
        origin: 'Bhandup',
        destination: 'CSMT',
        travelTime: '12:30 PM',
      })
    );
  assert.match(render(schedules.slice(0, 1)), /1 available schedule row\./);
  assert.match(render(schedules.slice(0, 2)), /2 available schedule rows\./);
});
