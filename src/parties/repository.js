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

async function nextId(branchId) {
  const count = await Party.countDocuments({ branchId });
  return `P${String(count + 1).padStart(3, '0')}`;
}

async function insert(party) {
  await Party.create(party);
}

async function waitingCount(branchId) {
  return Party.countDocuments({ branchId, state: 'waiting' });
}

function waitingOf(branchId) {
  return Party.find({ branchId, state: 'waiting' })
    .sort({ joinedAt: 1 })
    .lean();
}

function byId(branchId, partyId) {
  return Party.findOne({ branchId, partyId }).lean();
}

async function markSeated(branchId, partyId, waitedMinutes) {
  await Party.updateOne(
    { branchId, partyId },
    { $set: { state: 'seated', waitedMinutes } }
  );
}

async function setState(branchId, partyId, state, session) {
  await Party.updateOne(
    { branchId, partyId },
    { $set: { state } },
    session ? { session } : {}
  );
}

module.exports = {
  nextId,
  insert,
  waitingCount,
  waitingOf,
  byId,
  markSeated,
  setState,
};
