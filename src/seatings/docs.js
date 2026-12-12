'use strict';
const { refusal, problem, ok, pathParam } = require('../docs');

const seatingId = pathParam('seatingId', 'The seating id, e.g. S204');
const noSuchSeating = (p) => refusal('No such seating',
  problem(404, '/errors/no-such-seating', 'No such seating', 'There is no seating S999', p));

const paths = {
  '/seatings': {
    post: {
      tags: ['seatings'],
      summary: 'Seat a party at a table (the real wait is stamped now)',
      requestBody: { required: true, content: { 'application/json': { example: { partyId: 'W031', table: 'T20' } } } },
      responses: {
        201: ok('Seated', { seatingId: 'S204', partyId: 'W031', table: 'T20', seatedAt: '2026-09-27T19:57:00Z', waitedMinutes: 47 }),
        400: refusal('The body fails validation', problem(400, '/errors/validation', 'Invalid request',
          'The request is not valid', '/seatings', { errors: [{ field: 'table', message: 'Required' }] })),
        404: refusal('The party or the table does not exist',
          problem(404, '/errors/no-such-party', 'No such party', 'Party W999 is not on the list of this branch', '/seatings'),
          problem(404, '/errors/no-such-table', 'No such table', 'Branch Baner has no table T99', '/seatings')),
        409: refusal('The table is too small, the party is already seated, the table is not cleared, or a larger party goes first',
          problem(409, '/errors/table-too-small', 'Table too small', 'Table T11 seats 4; the party has 6', '/seatings'),
          problem(409, '/errors/already-seated', 'Already seated', 'Party W031 is already at a table', '/seatings'),
          problem(409, '/errors/table-not-cleared', 'Table not cleared',
            'Table T12 has not been cleared since its last party', '/seatings'),
          problem(409, '/errors/overtaking', 'Overtaking',
            'A smaller party cannot take a larger table here: party W030 is waiting and fits table T11', '/seatings',
            { mustSeatFirst: 'W030' })),
      },
    },
  },
  '/seatings/{seatingId}/leave': {
    post: {
      tags: ['seatings'],
      summary: 'The party has left: the table is uncleared until someone clears it',
      parameters: [seatingId],
      responses: {
        200: ok('Left', { seatingId: 'S204', leftAt: '2026-09-27T21:20:00Z' }),
        404: noSuchSeating('/seatings/S999/leave'),
        409: refusal('The party has already left', problem(409, '/errors/already-left', 'Already left',
          'The party of seating S204 has already left', '/seatings/S204/leave')),
      },
    },
  },
  '/seatings/{seatingId}/clear': {
    post: {
      tags: ['seatings'],
      summary: 'The table is cleared: the turn is stamped and the table is free',
      parameters: [seatingId],
      responses: {
        200: ok('Cleared', { seatingId: 'S204', table: 'T20', turnMinutes: 83, clearedAt: '2026-09-27T21:26:00Z' }),
        404: noSuchSeating('/seatings/S999/clear'),
        409: refusal('Clear comes after leave, and only once',
          problem(409, '/errors/not-left-yet', 'Not left yet',
            'The party of seating S204 has not left: clear comes after leave', '/seatings/S204/clear'),
          problem(409, '/errors/already-cleared', 'Already cleared', 'Seating S204 has already been cleared',
            '/seatings/S204/clear')),
      },
    },
  },
};

module.exports = { paths };
