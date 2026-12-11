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
async function nextId(branchId, session) {
  const count = await Seating.countDocuments({ branchId }, { session });
  return `S${String(count + 1).padStart(3, '0')}`;
}

async function insert(seating, session) {
  await Seating.create([seating], { session });
}

function byIds(seatingIds) {
  return Seating.find({ seatingId: { $in: seatingIds } }).lean();
}

/** The party's latest seating, or null. */
function ofParty(branchId, partyId) {
  return Seating.findOne({ branchId, partyId }).sort({ seatedAt: -1 }).lean();
}

function byId(branchId, seatingId, session) {
  return Seating.findOne({ branchId, seatingId }).session(session).lean();
}

async function markLeft(branchId, seatingId, leftAt, session) {
  await Seating.updateOne({ branchId, seatingId }, { $set: { leftAt } }, { session });
}

/** The seating is over: when it was cleared, and the turn the table earned (seated to left). */
async function markCleared(branchId, seatingId, { clearedAt, turnMinutes }, session) {
  await Seating.updateOne({ branchId, seatingId }, { $set: { clearedAt, turnMinutes } }, { session });
}

module.exports = { nextId, insert, byIds, ofParty, byId, markLeft, markCleared };
