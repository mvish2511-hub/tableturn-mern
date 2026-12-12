'use strict';
const tables = require('./tables/docs');
const waitlist = require('./waitlist/docs');
const parties = require('./parties/docs');
const seatings = require('./seatings/docs');

/** The OpenAPI 3 document, put together from each feature's own description. */
const document = {
  openapi: '3.0.3',
  info: { title: 'TableTurn', version: '1.0.0', description: 'The waitlist and the floor of one restaurant branch.' },
  tags: [
    { name: 'tables', description: 'The floor and its tables' },
    { name: 'waitlist', description: 'Parties joining the list' },
    { name: 'parties', description: 'One party and its history' },
    { name: 'seatings', description: 'Seating, leaving and clearing' },
    { name: 'settings', description: 'What the app was started with' },
  ],
  paths: { ...tables.paths, ...waitlist.paths, ...parties.paths, ...seatings.paths },
};

module.exports = { document };
