/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  formatLocalizedNumber,
  formatLocalizedTime,
  type SupportedLocale,
} from './localeFormat';

export type PingTone = 'casual' | 'formal';
export type PingFormat = 'whatsapp' | 'slack' | 'sms';

export const SMS_LIMIT = 160;
export const UNICODE_SMS_LIMIT = 70;

function usesUnicodeSms(text: string, locale: SupportedLocale): boolean {
  return locale !== 'en-IN' || /[^\x00-\x7F]/.test(text);
}

function truncateSms(text: string, limit: number, unicode: boolean): string {
  if (text.length <= limit) return text;
  if (!unicode) {
    return `${text.slice(0, limit - 3).trimEnd()}...`;
  }
  const suffix = '...';
  const budget = limit - suffix.length;
  const units = typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function'
    ? [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text)].map((p) => p.segment)
    : Array.from(text);
  let result = '';
  for (const unit of units) {
    if (result.length + unit.length > budget) break;
    result += unit;
  }
  return `${result.trimEnd()}${suffix}`;
}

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
export function formatStatusPing(
  d: PingDetails,
  format: PingFormat,
  tone: PingTone,
  locale: SupportedLocale = 'en-IN',
): string {
  const route = `${d.origin} → ${d.destination}`;
  const formal = tone === 'formal';
  const heading = formal ? 'Commute advisory' : 'Commute heads-up';
  const travelTime = formatLocalizedTime(d.travelTime, locale) || d.travelTime;
  const departure = d.departure ? (formatLocalizedTime(d.departure, locale) || d.departure) : undefined;
  const alertCount = formatLocalizedNumber(d.advisories.length, locale);

  if (format === 'sms') {
    // "->" instead of "→": one non-GSM character shrinks an SMS segment to 70.
    const text = [
      `${formal ? 'Advisory' : 'FYI'} ${d.origin}->${d.destination} ${travelTime}: ${d.verdict} (${d.delay}).`,
      departure ? `Leave ${departure}.` : '',
      d.advisories.length ? `Alerts: ${alertCount}.` : '',
      d.action,
    ].filter(Boolean).join(' ').replace(/—/g, '-');
    const unicode = usesUnicodeSms(text, locale);
    const limit = unicode ? UNICODE_SMS_LIMIT : SMS_LIMIT;
    return truncateSms(text, limit, unicode);
  }

  if (format === 'slack') {
    return [
      `:train: *${heading}: ${route}*`,
      `• *Time:* ${travelTime}`,
      `• *Status:* ${d.verdict} (${d.delay})`,
      `• *${formal ? 'Recommended action' : 'Plan'}:* ${d.action}`,
      ...(departure ? [`• *Departure:* ${departure}`] : []),
      ...d.advisories.map((a) => `• *Advisory:* ${a}`),
    ].join('\n');
  }

  return [
    `🚆 *${heading}*`,
    `📍 ${route} at ${travelTime}`,
    `⏱️ *${d.verdict}* (${d.delay})`,
    `✅ ${formal ? 'Recommended action: ' : ''}${d.action}`,
    ...(departure ? [`🕒 Departure: ${departure}`] : []),
    ...d.advisories.map((a) => `⚠️ ${a}`),
  ].join('\n');
}
