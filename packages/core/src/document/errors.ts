import { z } from 'zod';

/** Base class for errors raised when a document can't be read or changed as asked. */
export class DocumentError extends Error {
  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}

export class SectionNotFoundError extends DocumentError {
  constructor(readonly sectionId: string) {
    super(`Section "${sectionId}" not found`);
  }
}

export class EntryNotFoundError extends DocumentError {
  constructor(readonly entryId: string) {
    super(`Entry "${entryId}" not found`);
  }
}

/** The edit would make the document invalid, e.g. a value of the wrong type or an unknown field. */
export class InvalidEditError extends DocumentError {
  static fromZod(error: z.ZodError): InvalidEditError {
    return new InvalidEditError(z.prettifyError(error));
  }
}
