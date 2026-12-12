import { Clock } from '../../src/common/clock.ts';

/** A clock that always tells the same time. */
export class FixedClock extends Clock {
  constructor(private readonly time: Date) {
    super();
  }

  now(): Date {
    return this.time;
  }
}
