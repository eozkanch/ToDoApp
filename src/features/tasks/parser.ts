import { addDays } from 'date-fns';
import type { Priority } from '@/db/db';
import { fromDay, isDay, toDay } from '@/lib/date';

export type TokenKind = 'date' | 'time' | 'project' | 'tag' | 'priority';

export interface Token {
  /** Stable key, used to dismiss a chip. */
  key: string;
  kind: TokenKind;
  raw: string;
  value: string;
}

export interface Parsed {
  title: string;
  tokens: Token[];
  dueDate?: string;
  dueTime?: string;
  projectName?: string;
  tagNames: string[];
  priority?: Priority;
}

// Sunday first, matching Date#getDay.
const WEEKDAYS = [
  ['pazar', 'sunday'],
  ['pazartesi', 'monday'],
  ['salı', 'tuesday'],
  ['çarşamba', 'wednesday'],
  ['perşembe', 'thursday'],
  ['cuma', 'friday'],
  ['cumartesi', 'saturday'],
];

/** Lowercase forms under both Turkish and English casing rules (I → ı or i). */
const forms = (word: string) => [word.toLocaleLowerCase('tr'), word.toLocaleLowerCase('en')];
const is = (word: string, ...targets: string[]) => forms(word).some((f) => targets.includes(f));

function matchDate(words: string[], i: number, now: Date): { length: number; day: string } | null {
  const word = words[i]!;
  const next = words[i + 1] ?? '';
  if (is(word, 'bugün', 'today')) return { length: 1, day: toDay(now) };
  if (is(word, 'yarın', 'tomorrow')) return { length: 1, day: toDay(addDays(now, 1)) };
  if (
    (is(word, 'gelecek', 'haftaya') && is(next, 'hafta')) ||
    (is(word, 'next') && is(next, 'week'))
  )
    return { length: 2, day: toDay(addDays(now, 7)) };
  if (is(word, 'haftaya')) return { length: 1, day: toDay(addDays(now, 7)) };

  const weekday = WEEKDAYS.findIndex((names) => is(word, ...names));
  if (weekday >= 0) {
    const diff = (weekday - now.getDay() + 7) % 7 || 7;
    return { length: 1, day: toDay(addDays(now, diff)) };
  }

  const numeric = /^(\d{1,2})[./](\d{1,2})(?:[./](\d{4}))?$/.exec(word);
  if (numeric) {
    const [, d, m, y] = numeric;
    const build = (year: number) => `${year}-${m!.padStart(2, '0')}-${d!.padStart(2, '0')}`;
    let day = build(y ? Number(y) : now.getFullYear());
    if (!isDay(day)) return null;
    // A date without a year that already passed means next year.
    if (!y && fromDay(day) < fromDay(toDay(now))) day = build(now.getFullYear() + 1);
    return isDay(day) ? { length: 1, day } : null;
  }
  return null;
}

export function parseQuickAdd(
  text: string,
  now = new Date(),
  dismissed: ReadonlySet<string> = new Set(),
): Parsed {
  const words = text.split(/\s+/).filter(Boolean);
  const rest: string[] = [];
  const result: Parsed = { title: '', tokens: [], tagNames: [] };

  const take = (kind: TokenKind, raw: string, value: string) => {
    const key = `${kind}:${raw.toLocaleLowerCase()}`;
    if (dismissed.has(key)) return false;
    result.tokens.push({ key, kind, raw, value });
    return true;
  };

  for (let i = 0; i < words.length; i++) {
    const word = words[i]!;

    if (/^#[\p{L}\p{N}_-]+$/u.test(word) && !result.projectName) {
      if (take('project', word, word.slice(1))) {
        result.projectName = word.slice(1);
        continue;
      }
    } else if (/^@[\p{L}\p{N}_-]+$/u.test(word)) {
      if (take('tag', word, word.slice(1))) {
        result.tagNames.push(word.slice(1));
        continue;
      }
    } else if (/^![1-4]$/.test(word) && !result.priority) {
      if (take('priority', word, word.slice(1))) {
        result.priority = Number(word[1]) as Priority;
        continue;
      }
    } else if (/^([01]?\d|2[0-3]):[0-5]\d$/.test(word) && !result.dueTime) {
      const time = word.padStart(5, '0');
      if (take('time', word, time)) {
        result.dueTime = time;
        continue;
      }
    } else if (!result.dueDate) {
      const match = matchDate(words, i, now);
      if (match) {
        const raw = words.slice(i, i + match.length).join(' ');
        if (take('date', raw, match.day)) {
          result.dueDate = match.day;
          i += match.length - 1;
          continue;
        }
      }
    }
    rest.push(word);
  }

  if (result.dueTime && !result.dueDate) result.dueDate = toDay(now);
  result.title = rest.join(' ');
  return result;
}
