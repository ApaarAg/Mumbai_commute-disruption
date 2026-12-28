import test from 'node:test';
import assert from 'node:assert/strict';
import { areSameStation, SAME_STATION_ERROR } from '../src/utils/stationSelect';

test('areSameStation matches identical stations ignoring case and whitespace', () => {
  assert.equal(areSameStation('Dadar', 'Dadar'), true);
  assert.equal(areSameStation('dadar', 'DADAR'), true);
  assert.equal(areSameStation(' Dadar ', 'Dadar'), true);
  assert.equal(areSameStation('  dadar\t', 'DADAR  '), true);
  assert.equal(SAME_STATION_ERROR, 'Origin and destination stations must be different.');
});

test('areSameStation allows different stations and leaves empty values to required checks', () => {
  assert.equal(areSameStation('Dadar', 'CSMT'), false);
  assert.equal(areSameStation(' dadar ', 'CSMT'), false);
  assert.equal(areSameStation('', ''), false);
  assert.equal(areSameStation('   ', '   '), false);
  assert.equal(areSameStation('Dadar', ''), false);
});
