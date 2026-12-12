'use strict';

/** A refusal the app gives. Services throw these; the error middleware turns them into problem+json. */
class DomainError extends Error {
  constructor(status, type, title, detail) {
    super(detail);
    this.status = status;
    this.type = type;
    this.title = title;
  }

  /** Extra fields for this refusal's answer (none by default). */
  extras() {
    return {};
  }
}

class ValidationError extends DomainError {
  /** @param errors [{ field, message }] */
  constructor(errors) {
    super(400, '/errors/validation', 'Invalid request', 'The request is not valid');
    this.errors = errors;
  }

  extras() {
    return { errors: this.errors };
  }
}

class NoSuchBranch extends DomainError {
  constructor(branch) {
    super(404, '/errors/no-such-branch', 'No such branch', `There is no branch ${branch}`);
  }
}

class NoSuchTable extends DomainError {
  constructor(branch, no) {
    super(404, '/errors/no-such-table', 'No such table', `Branch ${branch} has no table ${no}`);
  }
}

class PartyTooBig extends DomainError {
  constructor(covers, maxCovers) {
    super(400, '/errors/party-too-big', 'Party too big', `No table here seats ${covers}; the largest seats ${maxCovers}`);
    this.maxCovers = maxCovers;
  }

  extras() {
    return { maxCovers: this.maxCovers };
  }
}

class NoSuchParty extends DomainError {
  constructor(partyId) {
    super(404, '/errors/no-such-party', 'No such party', `Party ${partyId} is not on the list of this branch`);
  }
}

class TableTooSmall extends DomainError {
  constructor(no, seats, covers) {
    super(409, '/errors/table-too-small', 'Table too small', `Table ${no} seats ${seats}; the party has ${covers}`);
  }
}

class AlreadySeated extends DomainError {
  constructor(partyId) {
    super(409, '/errors/already-seated', 'Already seated', `Party ${partyId} is already at a table`);
  }
}

class TableNotCleared extends DomainError {
  constructor(no) {
    super(409, '/errors/table-not-cleared', 'Table not cleared', `Table ${no} has not been cleared since its last party`);
  }
}

class NoSuchSeating extends DomainError {
  constructor(seatingId) {
    super(404, '/errors/no-such-seating', 'No such seating', `There is no seating ${seatingId}`);
  }
}

class AlreadyLeft extends DomainError {
  constructor(seatingId) {
    super(409, '/errors/already-left', 'Already left', `The party of seating ${seatingId} has already left`);
  }
}

class NotLeftYet extends DomainError {
  constructor(seatingId) {
    super(409, '/errors/not-left-yet', 'Not left yet', `The party of seating ${seatingId} has not left: clear comes after leave`);
  }
}

class AlreadyCleared extends DomainError {
  constructor(seatingId) {
    super(409, '/errors/already-cleared', 'Already cleared', `Seating ${seatingId} has already been cleared`);
  }
}

class Overtaking extends DomainError {
  /** @param mustSeatFirst the waiting party that goes first, or null when the setting never upgrades */
  constructor(table, mustSeatFirst) {
    const why = mustSeatFirst ? `party ${mustSeatFirst} is waiting and fits table ${table}` : `table ${table} is kept for its size`;
    super(409, '/errors/overtaking', 'Overtaking', `A smaller party cannot take a larger table here: ${why}`);
    this.mustSeatFirst = mustSeatFirst;
  }

  extras() {
    return this.mustSeatFirst ? { mustSeatFirst: this.mustSeatFirst } : {};
  }
}

module.exports = {
  DomainError, ValidationError, NoSuchBranch, NoSuchTable, PartyTooBig, NoSuchParty, TableTooSmall, AlreadySeated,
  TableNotCleared, NoSuchSeating, AlreadyLeft, NotLeftYet, AlreadyCleared, Overtaking,
};
