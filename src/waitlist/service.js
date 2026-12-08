'use strict';
const { PartyTooBig } = require('../errors');
const { wholeSecond, iso } = require('../time');

const BRANCH = 'Baner';

function makeWaitlistService({ parties, tables, settings, clock }) {
  /**
   * A party joins the list: refused if no table here could ever seat it. Its position is counted at insert, and the
   * wait it is quoted (the setting) is stored with the clock's time.
   */
  async function join({ name, covers, phone }) {
    const maxCovers = await tables.largestSeats(BRANCH);
    if (covers > maxCovers) throw new PartyTooBig(covers, maxCovers);
    const joinedAt = wholeSecond(clock.now());
    const party = {
      branchId: BRANCH, partyId: await parties.nextId(BRANCH), name, covers, phone: phone || null, state: 'waiting',
      joinedAt, position: 1 + await parties.waitingCount(BRANCH),
      quotedMinutes: settings.defaultQuoteMinutes, quotedAt: joinedAt,
    };
    await parties.insert(party);
    return {
      partyId: party.partyId, name, covers, position: party.position, joinedAt: iso(joinedAt),
      quotedMinutes: party.quotedMinutes, quotedAt: iso(joinedAt),
    };
  }

  return { join };
}

module.exports = { makeWaitlistService };
