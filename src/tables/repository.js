'use strict';
const mongoose = require('mongoose');

const Branch = mongoose.model('Branch', new mongoose.Schema({
  code: { type: String, required: true, unique: true },
  name: { type: String, required: true },
}, { collection: 'branches' }));

const tableSchema = new mongoose.Schema({
  branchId: { type: String, required: true },
  no: { type: String, required: true },
  seats: { type: Number, required: true },
  section: {
    type: String,
    enum: ['Window', 'Garden', 'Indoor'],
    required: true
  },
  currentSeatingId: { type: String, default: null },
  clearedAt: { type: Date, default: null },
}, { collection: 'tables' });

tableSchema.index({ branchId: 1, no: 1 }, { unique: true });

const Table = mongoose.model('Table', tableSchema);

function branchExists(code) {
  return Branch.exists({ code });
}

async function addBranch({ code, name, tables }) {
  await Branch.create({ code, name });
  await Table.insertMany(
    tables.map((t) => ({
      branchId: code,
      no: t.no,
      seats: t.seats,
      section: t.section
    }))
  );
}

function tablesOf(branchId) {
  return Table.find({ branchId }).sort({ no: 1 }).lean();
}

function table(branchId, no, session) {
  return Table.findOne({ branchId, no }).session(session).lean();
}

async function largestSeats(branchId, session) {
  const largest = await Table.findOne({ branchId })
    .sort({ seats: -1 })
    .session(session)
    .lean();

  return largest ? largest.seats : 0;
}

async function occupy(branchId, no, seatingId, session) {
  await Table.updateOne(
    { branchId, no },
    { $set: { currentSeatingId: seatingId } },
    { session }
  );
}

/** The table is free again: no current seating, and when it was cleared. */
async function release(branchId, no, clearedAt, session) {
  await Table.updateOne({ branchId, no }, { $set: { currentSeatingId: null, clearedAt } }, { session });
}

module.exports = { branchExists, addBranch, tablesOf, table, largestSeats, occupy, release };
