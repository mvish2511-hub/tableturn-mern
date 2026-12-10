'use strict';
const request = require('supertest');
const { createApp } = require('../src/app');
const partyRepository = require('../src/parties/repository');
const { testDatabase } = require('./helpers');

const db = testDatabase('turns');
beforeAll(() => db.start());
afterAll(() => db.stop());

/** Supertest on an app whose clock reads this time. */
function at(time) {
  return request(createApp({ settings: db.settings, clock: { now: () => new Date(time) } }));
}

async function seated(covers, table) {
  const partyId = (await db.api().post('/waitlist').send({ name: 'Kulkarni', covers })).body.partyId;
  return (await db.api().post('/seatings').send({ partyId, table })).body.seatingId;
}

test('leave then clear: the turn is seated to left, and the table is free again', async () => {
  const seatingId = await seated(6, 'T20');

  const left = await at('2026-09-27T20:33:00Z').post(`/seatings/${seatingId}/leave`);
  const cleared = await at('2026-09-27T20:39:00Z').post(`/seatings/${seatingId}/clear`);

  expect(left.status).toBe(200);
  expect(cleared.status).toBe(200);
  expect(cleared.body.turnMinutes).toBe(83);
  expect((await db.api().get('/branches/Baner/tables/T20')).body.state).toBe('free');
});

test('a second leave is a 409 already-left, and a second clear a 409 already-cleared', async () => {
  const seatingId = await seated(2, 'T02');
  await db.api().post(`/seatings/${seatingId}/leave`);
  await db.api().post(`/seatings/${seatingId}/clear`);

  const leaveAgain = await db.api().post(`/seatings/${seatingId}/leave`);
  const clearAgain = await db.api().post(`/seatings/${seatingId}/clear`);

  expect(leaveAgain.body.type).toBe('/errors/already-left');
  expect(clearAgain.body.type).toBe('/errors/already-cleared');
});

test('when the party update fails, the clear is a 500 and the table stays uncleared', async () => {
  const seatingId = await seated(2, 'T03');
  await db.api().post(`/seatings/${seatingId}/leave`);
  jest.spyOn(partyRepository, 'setState').mockRejectedValueOnce(new Error('the party write failed'));

  const res = await db.api().post(`/seatings/${seatingId}/clear`);

  expect(res.status).toBe(500);
  expect((await db.api().get('/branches/Baner/tables/T03')).body.state).toBe('uncleared');
});
