import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CircuitBreaker } from './circuit-breaker.ts';

const options = {
  failureThreshold: 2,
  cooldownMs: 1000,
  isFailure: (error: unknown) => error instanceof TypeError,
};
const unavailable = () => Promise.reject(new TypeError('offline'));

describe('CircuitBreaker', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('blocks requests until the deadline, then admits just one recovery call', async () => {
    const breaker = new CircuitBreaker(options);
    await expect(breaker.tryRun(unavailable)).rejects.toThrow('offline');
    expect(breaker.state).toBe('closed');
    await expect(breaker.tryRun(unavailable)).rejects.toThrow('offline');
    expect(breaker.state).toBe('open');

    const probe = vi.fn(() => Promise.resolve('ok'));
    vi.advanceTimersByTime(999);
    expect(breaker.retryAfterMs).toBe(1);
    expect(breaker.tryRun(probe)).toBeNull();
    expect(probe).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(breaker.state).toBe('half-open');
    const pending = breaker.tryRun(probe);
    expect(breaker.tryRun(probe)).toBeNull();
    await expect(pending).resolves.toBe('ok');
    expect(probe).toHaveBeenCalledTimes(1);
    expect(breaker.state).toBe('closed');
    await expect(breaker.tryRun(unavailable)).rejects.toThrow('offline');
    expect(breaker.state).toBe('closed');
  });

  it('starts a fresh cooldown on a failed probe and closes on a business error', async () => {
    const breaker = new CircuitBreaker({ ...options, failureThreshold: 1 });
    await expect(breaker.tryRun(unavailable)).rejects.toThrow('offline');
    vi.advanceTimersByTime(1000);
    await expect(breaker.tryRun(unavailable)).rejects.toThrow('offline');
    expect(breaker.state).toBe('open');
    expect(breaker.retryAfterMs).toBe(1000);
    vi.advanceTimersByTime(1000);
    const invalid = new Error('invalid');
    await expect(breaker.tryRun(() => Promise.reject(invalid))).rejects.toBe(invalid);
    expect(breaker.state).toBe('closed');
  });

  it('counts consecutive failures independently per instance', async () => {
    const breaker = new CircuitBreaker(options);
    await expect(breaker.tryRun(unavailable)).rejects.toThrow();
    await breaker.tryRun(() => Promise.resolve(true));
    await expect(breaker.tryRun(unavailable)).rejects.toThrow();
    expect(breaker.state).toBe('closed');
    await expect(breaker.tryRun(unavailable)).rejects.toThrow();
    expect(breaker.state).toBe('open');
    expect(new CircuitBreaker(options).state).toBe('closed');
  });
});
