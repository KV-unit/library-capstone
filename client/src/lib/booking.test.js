import { describe, it, expect } from 'vitest';
import {
  todayString,
  timeString,
  validateBooking,
} from './booking';

const now = new Date(2026, 11, 4, 14, 30);

const validBooking = {
  spaceId: 1,
  date: '2026-12-05',
  startTime: '10:00',
  endTime: '11:00',
};

describe('todayString', () => {
  it('returns the local date in YYYY-MM-DD format', () => {
    expect(todayString(now)).toBe('2026-12-04');
  });
});

describe('timeString', () => {
  it('returns the local time in HH:MM format', () => {
    expect(timeString(now)).toBe('14:30');
  });
});

describe('validateBooking', () => {
  it('accepts a valid booking', () => {
    expect(validateBooking(validBooking, now)).toEqual({});
  });

  it('requires a space', () => {
    expect(validateBooking({ ...validBooking, spaceId: null }, now))
      .toHaveProperty('spaceId');
  });

  it('requires a date', () => {
    expect(validateBooking({ ...validBooking, date: '' }, now))
      .toHaveProperty('date');
  });

  it('rejects a date in the past', () => {
    expect(validateBooking({ ...validBooking, date: '2026-12-03' }, now))
      .toHaveProperty('date', 'That date has already passed.');
  });

  it('requires a start time', () => {
    expect(validateBooking({ ...validBooking, startTime: '' }, now))
      .toHaveProperty('startTime');
  });

  it('requires an end time', () => {
    expect(validateBooking({ ...validBooking, endTime: '' }, now))
      .toHaveProperty('endTime');
  });

  it('rejects an end time before the start time', () => {
    expect(validateBooking({ ...validBooking, endTime: '09:00' }, now))
      .toHaveProperty('endTime');
  });

  it('rejects an earlier time on the current date', () => {
    expect(validateBooking({
      ...validBooking,
      date: '2026-12-04',
      startTime: '13:00',
    }, now)).toHaveProperty('startTime', 'That start time has already passed.');
  });
});
