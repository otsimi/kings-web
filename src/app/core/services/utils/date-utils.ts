export const APP_TIME_ZONE = 'Africa/Nairobi';

// =============================================
// CURRENT DATE
// =============================================

export function getTodayDate(): string {

  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: APP_TIME_ZONE
  }).format(new Date());

}

// =============================================
// DISPLAY DATE
// =============================================

export function getFormattedToday(): string {

  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: APP_TIME_ZONE
  }).format(new Date());

}

// =============================================
// PARSE FIRESTORE DATE
// =============================================

export function parsePredictionDate(
  value: string
): number {

  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/
    .exec(value.trim());

  if (!match) {
    return NaN;
  }

  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);

  const timestamp = Date.UTC(
    year,
    month - 1,
    day
  );

  const date = new Date(timestamp);

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return NaN;
  }

  return timestamp;

}

// =============================================
// PARSE MATCH TIME
// =============================================

export function parseMatchTime(
  value: string
): number {

  const match = /^(\d{1,2}):(\d{2})$/
    .exec(value.trim());

  if (!match) {
    return 1440;
  }

  const hours = Number(match[1]);
  const minutes = Number(match[2]);

  if (
    hours > 23 ||
    minutes > 59
  ) {
    return 1440;
  }

  return hours * 60 + minutes;

  

}

// =============================================
// CONVERT FIRESTORE DATE TO ISO DATE
// dd/MM/yyyy -> yyyy-MM-dd
// =============================================

export function toIsoDate(value: string): string {

  const timestamp = parsePredictionDate(value);

  if (!Number.isFinite(timestamp)) {
    return '';
  }

  return new Date(timestamp)
    .toISOString()
    .slice(0, 10);

}


// =============================================
// CONVERT ISO DATE TO FIRESTORE DATE
// yyyy-MM-dd -> dd/MM/yyyy
// =============================================

export function fromIsoDate(value: string): string {

  const match = /^(\d{4})-(\d{2})-(\d{2})$/
    .exec(value);

  if (!match) {
    return '';
  }

  const result =
    `${match[3]}/${match[2]}/${match[1]}`;

  return Number.isFinite(
    parsePredictionDate(result)
  ) ? result : '';

}


// =============================================
// SHIFT DATE
// =============================================

export function shiftPredictionDate(
  value: string,
  days: number
): string {

  const timestamp = parsePredictionDate(value);

  if (!Number.isFinite(timestamp)) {
    return '';
  }

  const date = new Date(timestamp);

  date.setUTCDate(
    date.getUTCDate() + days
  );

  return fromIsoDate(
    date.toISOString().slice(0, 10)
  );

}


// =============================================
// FORMAT SELECTED DATE
// =============================================

export function formatPredictionDate(
  value: string
): string {

  const timestamp = parsePredictionDate(value);

  if (!Number.isFinite(timestamp)) {
    return '';
  }

  return new Intl.DateTimeFormat('en-GB', {

    weekday: 'long',

    day: 'numeric',

    month: 'long',

    year: 'numeric',

    timeZone: 'UTC'

  }).format(new Date(timestamp));

}


// =============================================
// GENERATE DATE NAVIGATION STRIP
// =============================================

export interface DateNavigationItem {

  date: string;

  day: string;

  weekday: string;

}


export function getDateNavigationItems(
  endDate: string,
  count: number = 7
): DateNavigationItem[] {

  const items: DateNavigationItem[] = [];

  for (let index = count - 1; index >= 0; index--) {

    const value = shiftPredictionDate(
      endDate,
      -index
    );

    const timestamp = parsePredictionDate(value);

    if (!Number.isFinite(timestamp)) {
      continue;
    }

    const date = new Date(timestamp);

    items.push({

      date: value,

      day: String(date.getUTCDate()),

      weekday: new Intl.DateTimeFormat(
        'en-GB',
        {
          weekday: 'short',
          timeZone: 'UTC'
        }
      ).format(date)

    });

  }

  return items;

}
