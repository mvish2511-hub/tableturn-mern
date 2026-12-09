'use strict';
const { NoSuchBranch, NoSuchTable } = require('../errors');

/** A table's state is derived from its current seating, on every read; nothing stores it. */
function stateOf(seating) {
  if (!seating) return 'free';
  return seating.leftAt === null ? 'seated' : 'uncleared';
}

function makeTableService({ repository, seatings, clock }) {
  /** A free table is exactly { no, seats, section, state }; a table in use adds its party and whole minutes seated. */
  function shape(tableDoc, seating) {
    const shaped = { no: tableDoc.no, seats: tableDoc.seats, section: tableDoc.section, state: stateOf(seating) };
    if (!seating) return shaped;
    const seatedMinutes = Math.floor((clock.now().getTime() - seating.seatedAt.getTime()) / 60000);
    return { ...shaped, partyId: seating.partyId, seatedMinutes };
  }

  /** The tables with their current seatings, shaped. */
  async function shapeAll(found) {
    const current = await seatings.byIds(found.filter((t) => t.currentSeatingId !== null).map((t) => t.currentSeatingId));
    const byId = new Map(current.map((st) => [st.seatingId, st]));
    return found.map((t) => shape(t, byId.get(t.currentSeatingId)));
  }

  async function requireBranch(branch) {
    if (!(await repository.branchExists(branch))) throw new NoSuchBranch(branch);
  }

  /** The floor, optionally one section and/or one state; `free` counts the free tables among those shown. */
  async function floor(branch, { section, state } = {}) {
    await requireBranch(branch);
    const tables = (await shapeAll(await repository.tablesOf(branch)))
      .filter((t) => (!section || t.section === section) && (!state || t.state === state));
    return { branch, free: tables.filter((t) => t.state === 'free').length, tables };
  }

  async function table(branch, no) {
    await requireBranch(branch);
    const found = await repository.table(branch, no);
    if (!found) throw new NoSuchTable(branch, no);
    return (await shapeAll([found]))[0];
  }

  return { floor, table };
}

module.exports = { makeTableService };
