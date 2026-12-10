'use strict';
const {
  NoSuchParty, NoSuchTable, AlreadySeated, TableNotCleared, TableTooSmall, NoSuchSeating, AlreadyLeft, NotLeftYet,
  AlreadyCleared,
} = require('../errors');
const { waitedMinutes } = require('../parties/service');
const { wholeSecond, iso } = require('../time');

const BRANCH = 'Baner';

/** The ticket's order of checks for a seating; the first failure wins, so a test can target each one. */
function checkCanSeat({ party, table, partyId, no }) {
  if (!party) throw new NoSuchParty(partyId);
  if (!table) throw new NoSuchTable(BRANCH, no);
  if (party.state !== 'waiting') throw new AlreadySeated(partyId);
  if (table.currentSeatingId !== null) throw new TableNotCleared(no);
  if (table.seats < party.covers) throw new TableTooSmall(no, table.seats, party.covers);
}

/** The seating, or a 404 refusal. */
async function requireSeating(seatings, seatingId, session) {
  const seating = await seatings.byId(BRANCH, seatingId, session);
  if (!seating) throw new NoSuchSeating(seatingId);
  return seating;
}

function makeSeatingService({ seatings, parties, tables, clock, inTransaction }) {
  /**
   * Seats a party at a table, after the checks: the party exists, the table exists, the party is not already seated,
   * the table is cleared, the table fits the party.
   */
  async function seat({ partyId, table: no }) {
    const party = await parties.byId(BRANCH, partyId);
    const table = await tables.table(BRANCH, no);
    checkCanSeat({ party, table, partyId, no });

    const seatedAt = wholeSecond(clock.now());
    const waited = waitedMinutes(party.joinedAt, seatedAt);
    const seatingId = await seatings.nextId(BRANCH);
    await seatings.insert({ branchId: BRANCH, seatingId, partyId, tableId: no, seatedAt });
    await tables.occupy(BRANCH, no, seatingId);
    await parties.markSeated(BRANCH, partyId, waited);
    return { seatingId, partyId, table: no, seatedAt: iso(seatedAt), waitedMinutes: waited };
  }

  /** The party gets up: the table is now uncleared. A second leave is refused, never a second stamp. */
  async function leave(seatingId) {
    const seating = await requireSeating(seatings, seatingId);
    if (seating.leftAt !== null) throw new AlreadyLeft(seatingId);
    const leftAt = wholeSecond(clock.now());
    await seatings.markLeft(BRANCH, seatingId, leftAt);
    await parties.setState(BRANCH, seating.partyId, 'left');
    return { seatingId, leftAt: iso(leftAt) };
  }

  /**
   * The server wipes the table. The seating gets its turn (seated to left: what the table earned, not how long the
   * wiping took), the table is free and the party cleared - all in one transaction, so the floor never shows a free
   * table with an open seating.
   */
  async function clear(seatingId) {
    return inTransaction(async (session) => {
      const seating = await requireSeating(seatings, seatingId, session);
      if (seating.clearedAt !== null) throw new AlreadyCleared(seatingId);
      if (seating.leftAt === null) throw new NotLeftYet(seatingId);
      const clearedAt = wholeSecond(clock.now());
      const turnMinutes = Math.floor((seating.leftAt.getTime() - seating.seatedAt.getTime()) / 60000);
      await seatings.markCleared(BRANCH, seatingId, { clearedAt, turnMinutes }, session);
      await tables.release(BRANCH, seating.tableId, clearedAt, session);
      await parties.setState(BRANCH, seating.partyId, 'cleared', session);
      return { seatingId, table: seating.tableId, turnMinutes, clearedAt: iso(clearedAt) };
    });
  }

  return { seat, leave, clear };
}

module.exports = { makeSeatingService };
