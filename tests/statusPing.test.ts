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

test('Hinglish keeps the route, time, delay and advisory codes intact on WhatsApp and Slack', () => {
  for (const format of ['whatsapp', 'slack'] as const) {
    const text = formatStatusPing({
      ...details, verdict: 'MINOR DELAY', advisories: ['BEST A-123 from Dadar'],
    }, format, 'hinglish');
    assert.ok(text.startsWith(format === 'slack' ? ':train:' : '🚆'));
    assert.ok(text.includes('Bhandup → CSMT'));
    assert.ok(text.includes('12:30 PM'));
    assert.ok(text.includes('Thoda delay hai (+15m)'));
    assert.ok(text.includes('01:00 PM ko niklo.'));
    assert.ok(text.includes('BEST A-123 from Dadar'));
  }
});

test('Hinglish SMS keeps whole route codes and timings when the action is long', () => {
  const trip = { ...details, verdict: 'REROUTE NEEDED', action: 'BEST A-123 try karo.' };
  const sms = formatStatusPing(trip, 'sms', 'hinglish');
  assert.ok(sms.includes('Dusra route lena padega'));
  assert.ok(sms.includes('BEST A-123'));
  const long = formatStatusPing({ ...trip, action: trip.action.repeat(20) }, 'sms', 'hinglish');
  assert.equal(long, 'Bhandup->CSMT 12:30 PM: Dusra route lena padega (+15m). 01:00 PM ko niklo.');
  assert.ok(long.length <= SMS_LIMIT);
});

test('Hinglish skips missing details and leaves unfamiliar verdicts unchanged', () => {
  const trip = { ...details, departure: undefined, advisories: [], delay: '0 mins' };
  const text = formatStatusPing({ ...trip, verdict: 'NO IMPACT' }, 'whatsapp', 'hinglish');
  assert.ok(text.includes('Route clear hai (0 mins)'));
  assert.doesNotMatch(text, /niklo|Dhyaan rahe|undefined/);
  assert.ok(formatStatusPing(trip, 'slack', 'hinglish').includes('Disrupted'));
});
