/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type PingTone = 'casual' | 'formal';
export type PingFormat = 'whatsapp' | 'slack' | 'sms';

export const SMS_LIMIT = 160;

export interface PingDetails {
  origin: string;
  destination: string;
  travelTime: string;
  verdict: string;
  delay: string;
  action: string;
  departure?: string;
  advisories: string[];
}

/** Builds the ready-to-send message for one channel in the chosen tone. */
export function formatStatusPing(d: PingDetails, format: PingFormat, tone: PingTone): string {
  const route = `${d.origin} → ${d.destination}`;
  const formal = tone === 'formal';
  const heading = formal ? 'Commute advisory' : 'Commute heads-up';

  if (format === 'sms') {
    // "->" instead of "→": one non-GSM character shrinks an SMS segment to 70.
    const text = [
      `${formal ? 'Advisory' : 'FYI'} ${d.origin}->${d.destination} ${d.travelTime}: ${d.verdict} (${d.delay}).`,
      d.departure ? `Leave ${d.departure}.` : '',
      d.advisories.length ? `Alerts: ${d.advisories.length}.` : '',
      d.action,
    ].filter(Boolean).join(' ').replace(/—/g, '-');
    return text.length > SMS_LIMIT ? `${text.slice(0, SMS_LIMIT - 3).trimEnd()}...` : text;
  }

  if (format === 'slack') {
    return [
      `:train: *${heading}: ${route}*`,
      `• *Time:* ${d.travelTime}`,
      `• *Status:* ${d.verdict} (${d.delay})`,
      `• *${formal ? 'Recommended action' : 'Plan'}:* ${d.action}`,
      ...(d.departure ? [`• *Departure:* ${d.departure}`] : []),
      ...d.advisories.map((a) => `• *Advisory:* ${a}`),
    ].join('\n');
  }

  return [
    `🚆 *${heading}*`,
    `📍 ${route} at ${d.travelTime}`,
    `⏱️ *${d.verdict}* (${d.delay})`,
    `✅ ${formal ? 'Recommended action: ' : ''}${d.action}`,
    ...(d.departure ? [`🕒 Departure: ${d.departure}`] : []),
    ...d.advisories.map((a) => `⚠️ ${a}`),
  ].join('\n');
}
