'use strict';
const {
  NoSuchParty, NoSuchTable, AlreadySeated, TableNotCleared, TableTooSmall, NoSuchSeating, AlreadyLeft, NotLeftYet,
  AlreadyCleared, Overtaking,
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

/**
 * The upgrade rule, checked once the table fits: a party may take a table with more seats than covers only as the
 * setting allows. Under `when_nobody_larger_waits`, a waiting party with more covers that the table could seat goes
 * first (the one that joined first is named).
 */
async function checkUpgrade({ parties, settings }, { party, table, session }) {
  if (table.seats === party.covers || settings.smallPartyUpgrade === 'always') return;
  if (settings.smallPartyUpgrade === 'never') throw new Overtaking(table.no, null);
  const [first] = await parties.largerWaiting(BRANCH, party.covers, table.seats, session);
  if (first) throw new Overtaking(table.no, first.partyId);
}

/**
 * Seats a party at a table inside the given transaction, after the checks: the party exists, the table exists, the
 * party is not already seated, the table is cleared, the table fits the party. The seating, the table, the party's
 * real wait and the seated event are written together.
 */
async function seatParty({ seatings, parties, tables, events, settings, clock }, { partyId, table: no }, session) {
  const party = await parties.byId(BRANCH, partyId, session);
  const table = await tables.table(BRANCH, no, session);
  checkCanSeat({ party, table, partyId, no });
  await checkUpgrade({ parties, settings }, { party, table, session });
  const seatedAt = wholeSecond(clock.now());
  const waited = waitedMinutes(party.joinedAt, seatedAt);
  const seatingId = await seatings.nextId(BRANCH, session);
  await seatings.insert({ branchId: BRANCH, seatingId, partyId, tableId: no, seatedAt }, session);
  await tables.occupy(BRANCH, no, seatingId, session);
  await parties.markSeated(BRANCH, partyId, waited, session);
  await events.record([{
    branchId: BRANCH, partyId, seatingId, kind: 'seated', at: seatedAt, data: { table: no, waitedMinutes: waited },
  }], session);
  return { seatingId, partyId, table: no, seatedAt: iso(seatedAt), waitedMinutes: waited };
}

function makeSeatingService({ seatings, parties, tables, events, settings, clock, inTransaction }) {
  /** Seats a party at a table, in one transaction. */
  async function seat(request) {
    return inTransaction((session) => seatParty({ seatings, parties, tables, events, settings, clock }, request, session));
  }

  /**
   * The party gets up: the table is now uncleared. A second leave is refused, never a second stamp. The seating, the
   * party and the left event are one transaction.
   */
  async function leave(seatingId) {
    return inTransaction(async (session) => {
      const seating = await requireSeating(seatings, seatingId, session);
      if (seating.leftAt !== null) throw new AlreadyLeft(seatingId);
      const leftAt = wholeSecond(clock.now());
      await seatings.markLeft(BRANCH, seatingId, leftAt, session);
      await parties.setState(BRANCH, seating.partyId, 'left', session);
      await events.record([{ branchId: BRANCH, partyId: seating.partyId, seatingId, kind: 'left', at: leftAt }], session);
      return { seatingId, leftAt: iso(leftAt) };
    });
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
      await events.record([{
        branchId: BRANCH, partyId: seating.partyId, seatingId, kind: 'cleared', at: clearedAt, data: { turnMinutes },
      }], session);
      return { seatingId, table: seating.tableId, turnMinutes, clearedAt: iso(clearedAt) };
    });
  }

  return { seat, leave, clear };
}

module.exports = { makeSeatingService };
