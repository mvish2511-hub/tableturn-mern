'use strict';
const { NoSuchParty } = require('../errors');
const { iso } = require('../time');

const BRANCH = 'Baner';

/** The real wait, stamped once at seating: whole minutes from joining to being seated, rounded down. */
function waitedMinutes(joinedAt, seatedAt) {
  return Math.floor((seatedAt.getTime() - joinedAt.getTime()) / 60000);
}

/**
 * A party as the API shows it (never the phone number). Once seated it also shows its real wait and its table (the
 * table of its seating).
 */
function shapeParty(p, seating) {
  const shaped = {
    partyId: p.partyId, name: p.name, covers: p.covers, state: p.state, position: p.position, joinedAt: iso(p.joinedAt),
    quotedMinutes: p.quotedMinutes, quotedAt: iso(p.quotedAt),
  };
  return seating ? { ...shaped, waitedMinutes: p.waitedMinutes, table: seating.tableId } : shaped;
}

/** An event as the API shows it: when, what, and its facts beside them. */
function shapeEvent(e) {
  return { at: iso(e.at), kind: e.kind, ...e.data };
}

function makePartyService({ repository, seatings, events }) {
  /** A party and its whole history: the events are the only history the API gives. */
  async function party(partyId) {
    const p = await repository.byId(BRANCH, partyId);
    if (!p) throw new NoSuchParty(partyId);
    const history = (await events.forParty(BRANCH, partyId)).map(shapeEvent);
    return { ...shapeParty(p, await seatings.ofParty(BRANCH, partyId)), events: history };
  }

  return { party };
}

module.exports = { makePartyService, waitedMinutes };
