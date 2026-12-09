'use strict';
const { testDatabase } = require('./helpers');

const db = testDatabase('seatings');
beforeAll(() => db.start());
afterAll(() => db.stop());

async function join(covers) {
  return (await db.api().post('/waitlist').send({ name: `Party of ${covers}`, covers })).body.partyId;
}

test('a party of six is seated at a six-top', async () => {
  const res = await db.api().post('/seatings').send({ partyId: await join(6), table: 'T20' });

  expect(res.status).toBe(201);
  expect(res.body.table).toBe('T20');
  expect(res.body.waitedMinutes).toBe(0);
});

test('a party of six at a four-top is a 409 table-too-small', async () => {
  const res = await db.api().post('/seatings').send({ partyId: await join(6), table: 'T11' });

  expect(res.status).toBe(409);
  expect(res.body.type).toBe('/errors/table-too-small');
});

test('a party already at a table is a 409 already-seated', async () => {
  const partyId = await join(6);
  await db.api().post('/seatings').send({ partyId, table: 'T21' });

  const res = await db.api().post('/seatings').send({ partyId, table: 'T22' });

  expect(res.status).toBe(409);
  expect(res.body.type).toBe('/errors/already-seated');
});

test('a table still in use is a 409 table-not-cleared', async () => {
  await db.api().post('/seatings').send({ partyId: await join(2), table: 'T01' });

  const res = await db.api().post('/seatings').send({ partyId: await join(2), table: 'T01' });

  expect(res.status).toBe(409);
  expect(res.body.type).toBe('/errors/table-not-cleared');
});
