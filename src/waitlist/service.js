'use strict';
const { PartyTooBig } = require('../errors');
const { wholeSecond, iso } = require('../time');

const BRANCH = 'Baner';

function makeWaitlistService({ waitlist, tables, events, settings, clock, inTransaction }) {
  /**
   * A party joins the list: refused if no table here could ever seat it. Its position is counted at insert, and the
   * wait it is quoted (the setting) is stored with the clock's time. The party and its joined and quoted events are
   * one transaction.
   */
  async function join({ name, covers, phone }) {
    const party = await inTransaction(async (session) => {
      const maxCovers = await tables.largestSeats(BRANCH, session);
      if (covers > maxCovers) throw new PartyTooBig(covers, maxCovers);
      const joinedAt = wholeSecond(clock.now());
      const made = {
        branchId: BRANCH, partyId: await waitlist.nextId(BRANCH, session), name, covers, phone: phone || null,
        state: 'waiting', joinedAt, position: 1 + await waitlist.waitingCount(BRANCH, session),
        quotedMinutes: settings.defaultQuoteMinutes, quotedAt: joinedAt,
      };
      await waitlist.insert(made, session);
      await events.record([
        { branchId: BRANCH, partyId: made.partyId, kind: 'joined', at: joinedAt, data: { covers } },
        { branchId: BRANCH, partyId: made.partyId, kind: 'quoted', at: joinedAt, data: { quotedMinutes: made.quotedMinutes } },
      ], session);
      return made;
    });
    const { joinedAt } = party;
    return {
      partyId: party.partyId, name, covers, position: party.position, joinedAt: iso(joinedAt),
      quotedMinutes: party.quotedMinutes, quotedAt: iso(joinedAt),
    };
  }

  /** The live settings, read-only, with the most covers any table here seats. */
  async function currentSettings() {
    return {
      defaultQuoteMinutes: settings.defaultQuoteMinutes, smallPartyUpgrade: settings.smallPartyUpgrade,
      maxCovers: await tables.largestSeats(BRANCH),
    };
  }

  return { join, currentSettings };
}

module.exports = { makeWaitlistService };
