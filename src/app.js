'use strict';
const express = require('express');
const { inTransaction } = require('./db');
const tableRepository = require('./tables/repository');
const partyRepository = require('./parties/repository');
const seatingRepository = require('./seatings/repository');
const eventRepository = require('./events/repository');
const { makeTableService } = require('./tables/service');
const { makeTableRouter } = require('./tables/router');
const { makeWaitlistService } = require('./waitlist/service');
const { makeWaitlistRouter } = require('./waitlist/router');
const { makePartyService } = require('./parties/service');
const { makePartyRouter } = require('./parties/router');
const { makeSeatingService } = require('./seatings/service');
const { makeSeatingRouter } = require('./seatings/router');
const { notFound, errorHandler } = require('./errors/middleware');

/** Builds the Express app. It never connects to the database and never listens: server.js and tests do that. */
function createApp({ settings, clock }) {
  const app = express();
  const tables = makeTableService({ repository: tableRepository, seatings: seatingRepository, clock });
  const waitlist = makeWaitlistService({
    parties: partyRepository, tables: tableRepository, events: eventRepository, settings, clock, inTransaction,
  });
  const parties = makePartyService({
    repository: partyRepository, seatings: seatingRepository, events: eventRepository,
  });
  const seatings = makeSeatingService({
    seatings: seatingRepository, parties: partyRepository, tables: tableRepository, events: eventRepository, clock,
    inTransaction,
  });

  app.use(express.json());
  app.use(makeTableRouter(tables));
  app.use(makeWaitlistRouter(waitlist));
  app.use(makePartyRouter(parties));
  app.use(makeSeatingRouter(seatings));
  app.use(notFound);
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
