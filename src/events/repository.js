'use strict';
const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema({
  branchId: { type: String, required: true },
  partyId: { type: String, required: true },
  seatingId: { type: String, default: null },
  kind: {
    type: String, required: true,
    enum: ['joined', 'quoted', 'seated', 'left', 'cleared', 'dropped', 'paged', 'billed'],
  },
  at: { type: Date, required: true },
  data: { type: Object, default: {} },
}, { collection: 'events' });

/** The log is append-only: any attempt to change or remove an event is refused here, whoever makes it. */
function refuse() {
  throw new Error('events are append-only: an event is never changed or deleted');
}
const CHANGES = ['updateOne', 'updateMany', 'replaceOne', 'findOneAndUpdate', 'findOneAndReplace', 'deleteOne',
  'deleteMany', 'findOneAndDelete'];
eventSchema.pre(CHANGES, { document: false, query: true }, refuse);
eventSchema.pre(['updateOne', 'deleteOne'], { document: true, query: false }, refuse);
eventSchema.pre('save', function refuseRewrite() {
  if (!this.isNew) refuse();
});

const Event = mongoose.model('Event', eventSchema);

/** Writes the events of one change, in order, inside the transaction of that change. */
async function record(events, session) {
  await Event.create(events.map((e) => ({ seatingId: null, data: {}, ...e })), { session, ordered: true });
}

/** A party's events, oldest first (same-time events in the order they were written). */
function forParty(branchId, partyId) {
  return Event.find({ branchId, partyId }).sort({ at: 1, _id: 1 }).lean();
}

module.exports = { record, forParty };
