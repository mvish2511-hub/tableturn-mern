'use strict';
const mongoose = require('mongoose');

const Seating = mongoose.model('Seating', new mongoose.Schema({
  branchId: { type: String, required: true },
  seatingId: { type: String, required: true, unique: true },
  partyId: { type: String, required: true },
  tableId: { type: String, required: true },
  seatedAt: { type: Date, required: true },
  leftAt: { type: Date, default: null },
  clearedAt: { type: Date, default: null },
  turnMinutes: { type: Number, default: null },
}, { collection: 'seatings' }));

/** The next seating id in the branch: 'S' and a number of at least three digits, S001 first. */
async function nextId(branchId) {
  const count = await Seating.countDocuments({ branchId });
  return `S${String(count + 1).padStart(3, '0')}`;
}

async function insert(seating) {
  await Seating.create(seating);
}

function byIds(seatingIds) {
  return Seating.find({ seatingId: { $in: seatingIds } }).lean();
}

/** The party's latest seating, or null. */
function ofParty(branchId, partyId) {
  return Seating.findOne({ branchId, partyId }).sort({ seatedAt: -1 }).lean();
}

module.exports = { nextId, insert, byIds, ofParty };

