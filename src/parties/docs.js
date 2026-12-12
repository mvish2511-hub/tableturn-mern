'use strict';
const { refusal, problem, ok, pathParam } = require('../docs');

const paths = {
  '/parties/{partyId}': {
    get: {
      tags: ['parties'],
      summary: 'One party: its quote, its real wait, its table and its events, oldest first',
      parameters: [pathParam('partyId', 'The party id, e.g. W031')],
      responses: {
        200: ok('The party', {
          partyId: 'W031', name: 'Kulkarni', covers: 6, state: 'cleared', position: 4, joinedAt: '2026-09-27T19:10:00Z',
          quotedMinutes: 40, quotedAt: '2026-09-27T19:10:00Z', waitedMinutes: 47, table: 'T20',
          events: [
            { at: '2026-09-27T19:10:00Z', kind: 'joined', covers: 6 },
            { at: '2026-09-27T19:10:00Z', kind: 'quoted', quotedMinutes: 40 },
            { at: '2026-09-27T19:57:00Z', kind: 'seated', table: 'T20', waitedMinutes: 47 },
            { at: '2026-09-27T21:20:00Z', kind: 'left' },
            { at: '2026-09-27T21:26:00Z', kind: 'cleared', turnMinutes: 83 },
          ],
        }),
        404: refusal('The party is not on the list of this branch',
          problem(404, '/errors/no-such-party', 'No such party', 'Party W999 is not on the list of this branch', '/parties/W999')),
      },
    },
  },
};

module.exports = { paths };
