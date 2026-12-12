'use strict';
const { Party } = require('../parties/repository');

/** The next party id in a branch: W001, W002, … based on how many parties that branch has ever had. */
async function nextId(branchId, session) {
  const count = await Party.countDocuments({ branchId }, { session });
  return `W${String(count + 1).padStart(3, '0')}`;
}

/** How many parties of the branch are still waiting (a new party's position is one more). */
function waitingCount(branchId, session) {
  return Party.countDocuments({ branchId, state: 'waiting' }, { session });
}

async function insert(party, session) {
  await Party.create([party], { session });
}

module.exports = { nextId, waitingCount, insert };
