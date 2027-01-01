import test from 'node:test';
import assert from 'node:assert/strict';
import { formatCommuteBrief } from '../src/utils/commuteBrief';
import type { ScheduleRow } from '../src/types/commute';

const baseTrain: ScheduleRow = {
  id: 'train-1',
  mode: 'Train',
  lineOrRoute: 'Fast Local · 1',
  trainType: 'Fast',
  scheduledDeparture: '08:45 AM',
  adjustedDeparture: '08:45 AM',
  durationMins: 42,
  adjustedDurationMins: 42,
  status: 'Available',
  statusNote: 'Scheduled service',
  platformOrFrequency: 'Platform 1',
};

test('formats a normal Train route with ETA and no extra delay or buffer', () => {
  const brief = formatCommuteBrief(baseTrain, 'CSMT', 'Thane');
  assert.equal(
    brief,
    [
      'COMMUTE UPDATE',
      'Route: CSMT → Thane',
      'Service: Train — Fast Local · 1',
      'Departure: 08:45 AM',
      'Estimated duration: 42 minutes',
      'Estimated arrival: 09:27 AM',
      'Status: Available',
      'Update: Scheduled service',
    ].join('\n'),
  );
  assert.ok(!brief.includes('Additional time:'));
  assert.ok(!brief.toLowerCase().includes('buffer'));
});

test('formats a BEST route with its serviceType tag when present', () => {
  const bus: ScheduleRow = {
    id: 'best-398',
    mode: 'BEST',
    lineOrRoute: '398 Ltd (Bhandup Station W to Powai IIT)',
    scheduledDeparture: '09:00 AM',
    adjustedDeparture: '09:00 AM',
    durationMins: 35,
    adjustedDurationMins: 35,
    status: 'Diverted',
    statusNote: 'Diverted via JVLR / Powai',
    serviceType: 'LIMITED',
    routeStatus: 'DIVERTED',
    platformOrFrequency: 'Every 12 mins',
  };

  const brief = formatCommuteBrief(bus, 'Bhandup Station (W)', 'Powai IIT Main Gate');
  assert.ok(brief.includes('Service: BEST Bus — 398 Ltd (Bhandup Station W to Powai IIT) (LIMITED)'));
  assert.ok(brief.includes('Estimated duration: 35 minutes'));
  assert.ok(brief.includes('Estimated arrival: 09:35 AM'));
  assert.ok(brief.includes('Status: Diverted'));
  assert.ok(brief.includes('Update: Diverted via JVLR / Powai'));
  assert.ok(!brief.includes('Additional time:'));
  assert.ok(!brief.toLowerCase().includes('buffer'));
});

test('includes additional estimated journey time for delayed or cancelled routes', () => {
  const delayed: ScheduleRow = {
    ...baseTrain,
    adjustedDurationMins: 67,
    status: 'Cancelled',
    statusNote: 'Affected by matched advisory',
  };

  const brief = formatCommuteBrief(delayed, 'Bhandup', 'CSMT');
  assert.ok(brief.includes('Estimated duration: 67 minutes'));
  assert.ok(brief.includes('Additional time: +25 minutes'));
  assert.ok(brief.includes('Estimated arrival: 09:52 AM'));
  assert.ok(brief.includes('Status: Cancelled'));
  assert.ok(brief.includes('Update: Affected by matched advisory'));
});

test('omits optional fields and ETA when values are empty or unparseable', () => {
  const sparse: ScheduleRow = {
    ...baseTrain,
    lineOrRoute: '   ',
    trainType: undefined,
    adjustedDeparture: 'not-a-time',
    durationMins: 0,
    adjustedDurationMins: 0,
    statusNote: '   ',
  };

  const brief = formatCommuteBrief(sparse, '', '');
  assert.ok(!brief.includes('Route:'));
  assert.ok(!brief.includes('Service:'));
  assert.ok(!brief.includes('Estimated duration:'));
  assert.ok(!brief.includes('Estimated arrival:'));
  assert.ok(!brief.includes('Update:'));
  assert.ok(!brief.includes('undefined'));
  assert.ok(brief.includes('Departure: not-a-time'));
  assert.ok(brief.includes('Status: Available'));
});

test('calculates arrival ETA across AM/PM and midnight rollover', () => {
  const lateNight: ScheduleRow = {
    ...baseTrain,
    adjustedDeparture: '11:45 PM',
    durationMins: 40,
    adjustedDurationMins: 40,
  };
  assert.ok(formatCommuteBrief(lateNight, 'CSMT', 'Thane').includes('Estimated arrival: 12:25 AM (next day)'));

  const noonRollover: ScheduleRow = {
    ...baseTrain,
    adjustedDeparture: '11:50 AM',
    durationMins: 20,
    adjustedDurationMins: 20,
  };
  assert.ok(formatCommuteBrief(noonRollover, 'CSMT', 'Thane').includes('Estimated arrival: 12:10 PM'));
});

test('singularizes 1-minute duration and extra time accurately', () => {
  const oneMin: ScheduleRow = {
    ...baseTrain,
    durationMins: 1,
    adjustedDurationMins: 2,
  };
  const brief = formatCommuteBrief(oneMin, 'Dadar', 'Matunga');
  assert.ok(brief.includes('Estimated duration: 2 minutes'));
  assert.ok(brief.includes('Additional time: +1 minute'));
});
