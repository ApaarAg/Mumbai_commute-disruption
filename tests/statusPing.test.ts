import test from 'node:test';
import assert from 'node:assert/strict';
import { formatStatusPing, SMS_LIMIT, type PingDetails } from '../src/utils/statusPing';

const details: PingDetails = {
  origin: 'Bhandup',
  destination: 'CSMT',
  travelTime: '12:30 PM',
  verdict: 'Disrupted',
  delay: '+15m',
  action: 'Consider Fast Local or a BEST alternative.',
  departure: '01:00 PM',
  advisories: ['Central line block Thane to Kurla'],
};

test('WhatsApp uses bold and emoji line markers', () => {
  const lines = formatStatusPing(details, 'whatsapp', 'casual').split('\n');
  assert.equal(lines[0], '🚆 *Commute heads-up*');
  assert.ok(lines.every((line) => /^\p{Extended_Pictographic}/u.test(line)));
  assert.ok(lines.includes('⚠️ Central line block Thane to Kurla'));
});

test('Slack uses mrkdwn bullets and keeps the tone', () => {
  const [head, ...rest] = formatStatusPing(details, 'slack', 'formal').split('\n');
  assert.equal(head, ':train: *Commute advisory: Bhandup → CSMT*');
  assert.ok(rest.every((line) => line.startsWith('• *')));
  assert.ok(rest.includes('• *Departure:* 01:00 PM'));
});

test('SMS stays within one segment, however long the input', () => {
  const short = formatStatusPing(details, 'sms', 'casual');
  assert.match(short, /^FYI Bhandup->CSMT 12:30 PM: Disrupted/);
  assert.ok(short.length <= SMS_LIMIT);

  const long = formatStatusPing({ ...details, action: 'Take the bus. '.repeat(30) }, 'sms', 'formal');
  assert.equal(long.length <= SMS_LIMIT, true);
  assert.ok(long.startsWith('Advisory '));
  assert.ok(long.endsWith('...'));
});

test('optional departure and advisories are left out', () => {
  const text = formatStatusPing({ ...details, departure: undefined, advisories: [] }, 'whatsapp', 'formal');
  assert.doesNotMatch(text, /Departure|⚠️/);
});
