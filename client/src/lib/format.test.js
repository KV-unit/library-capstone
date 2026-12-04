import { describe, it, expect } from 'vitest';
import { formatDate, formatMoney, BORROW_LABELS } from './format';

describe('formatDate', () => {
  it('formats a valid date', () => {
    expect(formatDate('2026-11-20T10:00:00.000Z')).toMatch(/20 Nov 2026/);
  });

  it('returns a dash for missing dates', () => {
    expect(formatDate(null)).toBe('-');
    expect(formatDate('')).toBe('-');
  });

  it('returns a dash for invalid dates', () => {
    expect(formatDate('not-a-date')).toBe('-');
  });
});

describe('formatMoney', () => {
  it('formats numbers to two decimal places', () => {
    expect(formatMoney(2.5)).toBe('2.50');
  });

  it('formats zero correctly', () => {
    expect(formatMoney(0)).toBe('0.00');
  });

  it('handles numeric strings', () => {
    expect(formatMoney('15.5')).toBe('15.50');
  });
});

describe('BORROW_LABELS', () => {
  it('provides labels for all borrow statuses', () => {
    expect(BORROW_LABELS).toEqual({
      PENDING: 'Pending',
      APPROVED: 'Approved',
      REJECTED: 'Rejected',
      RETURNED: 'Returned',
    });
  });
});
