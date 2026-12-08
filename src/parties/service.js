'use strict';
const { NoSuchParty } = require('../errors');
const { iso } = require('../time');

const BRANCH = 'Baner';

/** The real wait, stamped once at seating: whole minutes from joining to being seated, rounded down. */
function waitedMinutes(joinedAt, seatedAt) {
  return Math.floor((seatedAt.getTime() - joinedAt.getTime()) / 60000);
}

/** A party as the API shows it (never the phone number); the real wait appears once it has been stamped. */
function shapeParty(p) {
  const shaped = {
    partyId: p.partyId, name: p.name, covers: p.covers, state: p.state, position: p.position, joinedAt: iso(p.joinedAt),
    quotedMinutes: p.quotedMinutes, quotedAt: iso(p.quotedAt),
  };
  return p.waitedMinutes === null ? shaped : { ...shaped, waitedMinutes: p.waitedMinutes };
}

function makePartyService({ repository }) {
  async function party(partyId) {
    const p = await repository.byId(BRANCH, partyId);
    if (!p) throw new NoSuchParty(partyId);
    return shapeParty(p);
  }

  return { party };
}

module.exports = { makePartyService, waitedMinutes };
