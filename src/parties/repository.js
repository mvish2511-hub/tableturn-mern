'use strict';
const mongoose = require('mongoose');

const partySchema = new mongoose.Schema({
  branchId: { type: String, required: true },
  partyId: { type: String, required: true },
  name: { type: String, required: true },
  covers: { type: Number, required: true },
  phone: { type: String, default: null },
  state: {
    type: String,
    enum: ['waiting', 'seated', 'left', 'cleared'],
    default: 'waiting',
  },
  joinedAt: { type: Date, required: true },
  position: Number,
  quotedMinutes: Number,
  quotedAt: Date,
  waitedMinutes: Number,
}, { collection: 'parties' });

partySchema.index(
  { branchId: 1, partyId: 1 },
  { unique: true }
);

const Party = mongoose.model('Party', partySchema);

function waitingOf(branchId) {
  return Party.find({ branchId, state: 'waiting' })
    .sort({ joinedAt: 1 })
    .lean();
}

function byId(branchId, partyId, session) {
  return Party.findOne({ branchId, partyId }).session(session).lean();
}

async function markSeated(branchId, partyId, waitedMinutes, session) {
  await Party.updateOne(
    { branchId, partyId },
    { $set: { state: 'seated', waitedMinutes } },
    { session }
  );
}

async function setState(branchId, partyId, state, session) {
  await Party.updateOne(
    { branchId, partyId },
    { $set: { state } },
    session ? { session } : {}
  );
}

/**
 * The waiting parties larger than `covers` that a table of `seats` could still seat, the one that joined first first.
 */
function largerWaiting(branchId, covers, seats, session) {
  return Party.find({ branchId, state: 'waiting', covers: { $gt: covers, $lte: seats } })
    .sort({ joinedAt: 1, partyId: 1 }).session(session).lean();
}

module.exports = {
  Party,
  waitingOf,
  byId,
  markSeated,
  setState,
  largerWaiting,
};
