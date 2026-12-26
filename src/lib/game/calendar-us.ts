import { daysInMonth, weekdayOf } from "./booking-data";

export type HolidayKind = "federal" | "observance" | "sport";

export interface UsHoliday {
  id: string;
  name: string;
  short: string;
  year: number;
  month: number;
  day: number;
  kind: HolidayKind;
  /** House dates stay dark. Television still goes. */
  dark: boolean;
  /** Gate bump when a card still runs. */
  boost: boolean;
}

function nthWeekday(year: number, month: number, weekday: number, n: number) {
  const first = weekdayOf(year, month, 1);
  return 1 + ((weekday - first + 7) % 7) + (n - 1) * 7;
}

function lastWeekday(year: number, month: number, weekday: number) {
  const dim = daysInMonth(year, month);
  const last = weekdayOf(year, month, dim);
  return dim - ((last - weekday + 7) % 7);
}

/** Anonymous Gregorian computus. */
export function easterSunday(year: number) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return { month, day };
}

function mark(
  year: number,
  month: number,
  day: number,
  id: string,
  name: string,
  short: string,
  kind: HolidayKind,
  dark: boolean,
  boost: boolean,
): UsHoliday {
  return { id, name, short, year, month, day, kind, dark, boost };
}

export function usHolidays(year: number): UsHoliday[] {
  const easter = easterSunday(year);
  const list: UsHoliday[] = [
    mark(year, 1, 1, "new-year", "New Year's Day", "NYD", "federal", true, false),
    mark(year, 1, nthWeekday(year, 1, 1, 3), "mlk", "Martin Luther King Jr. Day", "MLK", "federal", false, false),
    mark(year, 2, nthWeekday(year, 2, 0, 2), "super-bowl", "Super Bowl Sunday", "SB", "sport", true, false),
    mark(year, 2, nthWeekday(year, 2, 1, 3), "presidents", "Presidents' Day", "Pres.", "federal", false, false),
    mark(year, easter.month, easter.day, "easter", "Easter Sunday", "Easter", "observance", true, false),
    mark(year, 5, lastWeekday(year, 5, 1), "memorial", "Memorial Day", "Mem.", "federal", false, true),
    mark(year, 6, 19, "juneteenth", "Juneteenth", "Juneteenth", "federal", false, false),
    mark(year, 7, 4, "july4", "Independence Day", "July 4", "federal", false, true),
    mark(year, 9, nthWeekday(year, 9, 1, 1), "labor", "Labor Day", "Labor", "federal", false, true),
    mark(year, 10, nthWeekday(year, 10, 1, 2), "columbus", "Columbus Day", "Columbus", "federal", false, false),
    mark(year, 11, 11, "veterans", "Veterans Day", "Veterans", "federal", false, false),
    mark(year, 11, nthWeekday(year, 11, 4, 4), "thanksgiving", "Thanksgiving", "Thanks.", "federal", true, false),
    mark(year, 12, 24, "xmas-eve", "Christmas Eve", "Xmas Eve", "observance", true, false),
    mark(year, 12, 25, "xmas", "Christmas Day", "Christmas", "federal", true, false),
    mark(year, 12, 31, "nye", "New Year's Eve", "NYE", "observance", false, true),
  ];
  return list.sort((a, b) => a.month - b.month || a.day - b.day);
}

export function holidayOn(year: number, month: number, day: number): UsHoliday | null {
  return usHolidays(year).find((h) => h.month === month && h.day === day) ?? null;
}

export function holidaysInMonth(year: number, month: number): UsHoliday[] {
  return usHolidays(year).filter((h) => h.month === month);
}

export function isDarkDay(year: number, month: number, day: number) {
  return Boolean(holidayOn(year, month, day)?.dark);
}

export function holidayGateMult(year: number, month: number, day: number) {
  const h = holidayOn(year, month, day);
  if (!h) return 1;
  if (h.boost) return 1.22;
  if (h.dark) return 0.62;
  return 0.92;
}

export function holidayEventName(shortName: string, year: number, month: number, day: number) {
  const h = holidayOn(year, month, day);
  if (h?.id === "july4") return `${shortName} Independence`;
  if (h?.id === "new-year" || (month === 1 && day <= 7)) return `${shortName} New Year`;
  if (h?.id === "nye") return `${shortName} New Year's Eve`;
  if (h?.id === "memorial") return `${shortName} Memorial`;
  if (h?.id === "labor") return `${shortName} Labor Day`;
  if (h?.id === "thanksgiving") return `${shortName} Thanksgiving`;
  return null;
}
