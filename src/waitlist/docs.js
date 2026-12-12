'use strict';
const { refusal, problem, ok } = require('../docs');

const paths = {
  '/waitlist': {
    post: {
      tags: ['waitlist'],
      summary: 'A party joins the list: a number, a place in the queue and a quoted wait',
      requestBody: {
        required: true,
        content: { 'application/json': { example: { name: 'Kulkarni', covers: 6, phone: '+919876543210' } } },
      },
      responses: {
        201: {
          ...ok('On the list', {
            partyId: 'W031', name: 'Kulkarni', covers: 6, position: 4, joinedAt: '2026-09-27T19:10:00Z',
            quotedMinutes: 40, quotedAt: '2026-09-27T19:10:00Z',
          }),
          headers: { Location: { schema: { type: 'string' }, description: '/parties/W031' } },
        },
        400: refusal('The body fails validation, or no table here could ever seat the party',
          problem(400, '/errors/validation', 'Invalid request', 'The request is not valid', '/waitlist',
            { errors: [{ field: 'covers', message: 'Expected number, received string' }] }),
          problem(400, '/errors/party-too-big', 'Party too big', 'No table here seats 9; the largest seats 6', '/waitlist',
            { maxCovers: 6 })),
      },
    },
  },
};

paths['/settings'] = {
  get: {
    tags: ['settings'],
    summary: 'The live settings, read-only',
    responses: {
      200: ok('Current settings', { defaultQuoteMinutes: 40, smallPartyUpgrade: 'when_nobody_larger_waits', maxCovers: 6 }),
    },
  },
};

module.exports = { paths };
