'use strict';
const { refusal, problem, ok, pathParam } = require('../docs');

const branch = pathParam('branch', 'The branch, e.g. Baner');
const noSuchBranch = problem(404, '/errors/no-such-branch', 'No such branch', 'There is no branch Kothrud', '/branches/Kothrud/tables');

const paths = {
  '/branches/{branch}/tables': {
    get: {
      tags: ['tables'],
      summary: 'The floor: every table with its seats, section and state, optionally filtered',
      parameters: [
        branch,
        { name: 'section', in: 'query', schema: { type: 'string', enum: ['Window', 'Garden', 'Indoor'] } },
        { name: 'state', in: 'query', schema: { type: 'string', enum: ['free', 'seated', 'uncleared'] } },
      ],
      responses: {
        200: ok('The floor (possibly an empty list)', {
          branch: 'Baner', free: 21, tables: [{ no: 'T01', seats: 2, section: 'Window', state: 'free' },
            { no: 'T11', seats: 4, section: 'Garden', state: 'seated', partyId: 'W029', seatedMinutes: 42 }],
        }),
        400: refusal('An unknown section or state', problem(400, '/errors/validation', 'Invalid request',
          'The request is not valid', '/branches/Baner/tables', { errors: [{ field: 'section', message: 'Invalid enum value' }] })),
        404: refusal('An unknown branch', noSuchBranch),
      },
    },
  },
  '/branches/{branch}/tables/{no}': {
    get: {
      tags: ['tables'],
      summary: 'One table: a table in use also names its party and how long it has been seated',
      parameters: [branch, pathParam('no', 'The table number, e.g. T11')],
      responses: {
        200: ok('The table', { no: 'T11', seats: 4, section: 'Garden', state: 'seated', partyId: 'W029', seatedMinutes: 42 }),
        404: refusal('No such table in this branch, or no such branch',
          problem(404, '/errors/no-such-table', 'No such table', 'Branch Baner has no table T99', '/branches/Baner/tables/T99'),
          noSuchBranch),
      },
    },
  },
};

module.exports = { paths };
