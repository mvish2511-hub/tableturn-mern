'use strict';
const express = require('express');
const request = require('supertest');
const { makeSeatingRouter } = require('../src/seatings/router');
const { errorHandler } = require('../src/errors/middleware');
const { TableTooSmall } = require('../src/errors');

/** The seating router and the error middleware alone: a fake service, no createApp, no database. */
function appWith(service) {
  const app = express();
  app.use(express.json());
  app.use(makeSeatingRouter(service));
  app.use(errorHandler);
  return app;
}

test('a TableTooSmall thrown by the service becomes a 409 table-too-small problem', async () => {
  const service = { seat: jest.fn().mockRejectedValue(new TableTooSmall('T11', 4, 6)) };

  const res = await request(appWith(service)).post('/seatings').send({ partyId: 'W001', table: 'T11' });

  expect(service.seat).toHaveBeenCalledWith({ partyId: 'W001', table: 'T11' });
  expect(res.status).toBe(409);
  expect(res.headers['content-type']).toMatch(/application\/problem\+json/);
  expect(res.body.type).toBe('/errors/table-too-small');
});

