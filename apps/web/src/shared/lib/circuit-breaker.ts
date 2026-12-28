export interface CircuitBreakerOptions {
  failureThreshold: number;
  cooldownMs: number;
  isFailure: (error: unknown) => boolean;
}

/** One protected operation at a time. The caller schedules retries. */
export class CircuitBreaker {
  private failures = 0;
  private inFlight = false;
  private probeAt: number | null = null;

  constructor(private readonly options: CircuitBreakerOptions) {
    if (!Number.isInteger(options.failureThreshold) || options.failureThreshold < 1) {
      throw new RangeError('failureThreshold must be a positive integer');
    }
    if (!Number.isFinite(options.cooldownMs) || options.cooldownMs <= 0) {
      throw new RangeError('cooldownMs must be positive and finite');
    }
  }

  get state(): 'closed' | 'open' | 'half-open' {
    if (this.probeAt === null) return 'closed';
    return Date.now() < this.probeAt ? 'open' : 'half-open';
  }

  get retryAfterMs(): number {
    return this.probeAt === null ? 0 : Math.max(0, this.probeAt - Date.now());
  }

  /** A null return means no request was sent, including during a recovery probe. */
  tryRun<T>(operation: () => Promise<T>): Promise<T> | null {
    if (this.inFlight || this.state === 'open') return null;
    this.inFlight = true;
    return this.run(operation);
  }

  private async run<T>(operation: () => Promise<T>): Promise<T> {
    try {
      const value = await operation();
      this.reset();
      return value;
    } catch (error) {
      if (!this.options.isFailure(error)) {
        // A business error still shows that the service is responding.
        this.reset();
      } else if (++this.failures >= this.options.failureThreshold) {
        this.probeAt = Date.now() + this.options.cooldownMs;
      }
      throw error;
    } finally {
      this.inFlight = false;
    }
  }

  private reset(): void {
    this.failures = 0;
    this.probeAt = null;
  }
}
