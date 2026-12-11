'use strict';
const mongoose = require('mongoose');
require('../src/events/repository');
const { testDatabase } = require('./helpers');

const db = testDatabase('events');
beforeAll(() => db.start());
afterAll(() => db.stop());

test('a party joined, seated, left and cleared shows those five events, in order', async () => {
  const partyId = (await db.api().post('/waitlist').send({ name: 'Kulkarni', covers: 6 })).body.partyId;
  const seatingId = (await db.api().post('/seatings').send({ partyId, table: 'T20' })).body.seatingId;
  await db.api().post(`/seatings/${seatingId}/leave`);
  await db.api().post(`/seatings/${seatingId}/clear`);

  const res = await db.api().get(`/parties/${partyId}`);

  expect(res.body.events.map((e) => e.kind)).toEqual(['joined', 'quoted', 'seated', 'left', 'cleared']);
  expect(res.body.events[2].table).toBe('T20');
});

test('an event cannot be changed or deleted', async () => {
  const Event = mongoose.model('Event');

  await expect(Event.updateOne({}, { $set: { kind: 'billed' } })).rejects.toThrow('append-only');
  await expect(Event.deleteMany({})).rejects.toThrow('append-only');
  expect(await Event.countDocuments()).toBeGreaterThan(0);
});
