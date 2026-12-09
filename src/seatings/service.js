'use strict';
const { NoSuchParty, NoSuchTable, AlreadySeated, TableNotCleared, TableTooSmall } = require('../errors');
const { waitedMinutes } = require('../parties/service');
const { wholeSecond, iso } = require('../time');

const BRANCH = 'Baner';

function makeSeatingService({ seatings, parties, tables, clock }) {
  /**
   * Seats a party at a table. The checks run in the ticket's order and the first failure wins: the party exists, the
   * table exists, the party is not already seated, the table is cleared, the table fits the party.
   */
  async function seat({ partyId, table: no }) {
    const party = await parties.byId(BRANCH, partyId);
    if (!party) throw new NoSuchParty(partyId);
    const table = await tables.table(BRANCH, no);
    if (!table) throw new NoSuchTable(BRANCH, no);
    if (party.state !== 'waiting') throw new AlreadySeated(partyId);
    if (table.currentSeatingId !== null) throw new TableNotCleared(no);
    if (table.seats < party.covers) throw new TableTooSmall(no, table.seats, party.covers);

    const seatedAt = wholeSecond(clock.now());
    const waited = waitedMinutes(party.joinedAt, seatedAt);
    const seatingId = await seatings.nextId(BRANCH);
    await seatings.insert({ branchId: BRANCH, seatingId, partyId, tableId: no, seatedAt });
    await tables.occupy(BRANCH, no, seatingId);
    await parties.markSeated(BRANCH, partyId, waited);
    return { seatingId, partyId, table: no, seatedAt: iso(seatedAt), waitedMinutes: waited };
  }

  return { seat };
}

module.exports = { makeSeatingService };
