'use strict';
const { waitedMinutes } = require('../src/parties/service');

test('the real wait is whole minutes from joining to seating, rounded down', () => {
  const joined = new Date('2026-09-27T19:10:00Z');

  expect(waitedMinutes(joined, new Date('2026-09-27T19:57:00Z'))).toBe(47);
  expect(waitedMinutes(joined, new Date('2026-09-27T19:57:59Z'))).toBe(47);
});
