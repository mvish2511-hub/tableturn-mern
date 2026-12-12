'use strict';
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const request = require('supertest');
const { createApp } = require('../src/app');
const { clock, testDatabase } = require('./helpers');

// Jest collects the test.each rows before any test runs, so the CSV is read now, synchronously.
const [header, ...lines] = fs.readFileSync(path.join(__dirname, 'rules.csv'), 'utf8').trim().split(/\r?\n/);
const keys = header.split(',');
const rows = lines.map((line) => Object.fromEntries(line.split(',').map((cell, i) => [keys[i], cell])));
const SETTINGS = ['when_nobody_larger_waits', 'never', 'always'];

const db = testDatabase('rules');
beforeAll(() => db.start());
afterAll(() => db.stop());

/** No party, seating or event, and every table free: each row starts on a fresh floor. */
async function freshFloor() {
  for (const name of ['parties', 'seatings', 'events']) await mongoose.connection.collection(name).deleteMany({});
  await mongoose.connection.collection('tables').updateMany({}, { $set: { currentSeatingId: null, clearedAt: null } });
}

/** Runs one row's steps with `SMALL_PARTY_UPGRADE` set to `upgrade`; the answer to its action. */
async function run(row, upgrade) {
  await freshFloor();
  const api = () => request(createApp({ settings: { ...db.settings, smallPartyUpgrade: upgrade }, clock }));
  const parties = [];
  let seatingId;
  const join = async (covers) => {
    const res = await api().post('/waitlist').send({ name: 'Guest', covers: Number(covers) });
    parties.push(res.body.partyId);
    return res;
  };
  const seat = async (table) => {
    const res = await api().post('/seatings').send({ partyId: parties[parties.length - 1], table });
    seatingId = res.body.seatingId || seatingId;
    return res;
  };
  for (const step of row.setup.split(';').filter(Boolean)) {
    const [what, arg] = step.split(' ');
    if (what === 'join') await join(arg);
    else if (what === 'seat') await seat(arg);
    else if (what === 'leave') await api().post(`/seatings/${seatingId}/leave`);
  }
  const [action, arg] = row.action.split(' ');
  return action === 'join' ? join(arg) : seat(arg);
}

describe.each(SETTINGS)('with SMALL_PARTY_UPGRADE %s', (upgrade) => {
  test.each(rows)('$case', async (row) => {
    const res = await run(row, upgrade);

    expect(res.status).toBe(Number(row[`status_${upgrade}`]));
    if (row[`type_${upgrade}`]) expect(res.body.type).toBe(row[`type_${upgrade}`]);
  });
});

test('across the three settings only the rows tagged upgrade change outcome', () => {
  const outcome = (row, upgrade) => `${row[`status_${upgrade}`]} ${row[`type_${upgrade}`]}`;
  const moved = rows.filter((row) => new Set(SETTINGS.map((u) => outcome(row, u))).size > 1);

  expect(moved.length).toBeGreaterThan(0);
  expect(moved.every((row) => row.tag === 'upgrade')).toBe(true);
});

test('GET /settings shows the values the app was given', async () => {
  const res = await request(createApp({ settings: { ...db.settings, smallPartyUpgrade: 'never' }, clock })).get('/settings');

  expect(res.body).toEqual({ defaultQuoteMinutes: 40, smallPartyUpgrade: 'never', maxCovers: 6 });
});
