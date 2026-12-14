export type CircuitState = 'CLOSED' | 'OPEN' | 'HALF_OPEN';

export class CircuitBreakerOpenError extends Error {
  public readonly status = 503;
  public readonly code = 'CIRCUIT_OPEN';
  public readonly breakerName: string;
  public readonly retryAfterSeconds: number;

  constructor(breakerName: string, retryAfterSeconds: number) {
    super(`Внешний сервис "${breakerName}" временно переведён в защитный режим восстановления.`);
    this.name = 'CircuitBreakerOpenError';
    this.breakerName = breakerName;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

export interface CircuitBreakerOptions {
  name: string;
  failureThreshold?: number;
  resetTimeoutMs?: number;
}

export interface CircuitBreakerSnapshot {
  name: string;
  state: CircuitState;
  consecutiveFailures: number;
  totalTrips: number;
  lastError: string | null;
  nextAttemptAt: string | null;
}

const breakerRegistry = new Map<string, CircuitBreaker>();

export class CircuitBreaker {
  public readonly name: string;
  private readonly failureThreshold: number;
  private readonly resetTimeoutMs: number;
  private state: CircuitState = 'CLOSED';
  private consecutiveFailures = 0;
  private totalTrips = 0;
  private nextAttemptMs = 0;
  private lastError: string | null = null;
  private halfOpenProbeInFlight = false;

  constructor(options: CircuitBreakerOptions) {
    this.name = options.name;
    this.failureThreshold = Math.max(1, options.failureThreshold ?? 5);
    this.resetTimeoutMs = Math.max(500, options.resetTimeoutMs ?? 30_000);
    breakerRegistry.set(this.name, this);
  }

  public getState(): CircuitState {
    if (this.state === 'OPEN' && Date.now() >= this.nextAttemptMs) {
      return 'HALF_OPEN';
    }
    return this.state;
  }

  public getSnapshot(): CircuitBreakerSnapshot {
    const effective = this.getState();
    return {
      name: this.name,
      state: effective,
      consecutiveFailures: this.consecutiveFailures,
      totalTrips: this.totalTrips,
      lastError: this.lastError,
      nextAttemptAt: this.nextAttemptMs > 0 ? new Date(this.nextAttemptMs).toISOString() : null,
    };
  }

  public reset(): void {
    this.state = 'CLOSED';
    this.consecutiveFailures = 0;
    this.nextAttemptMs = 0;
    this.lastError = null;
    this.halfOpenProbeInFlight = false;
  }

  public recordSuccess(): void {
    this.state = 'CLOSED';
    this.consecutiveFailures = 0;
    this.nextAttemptMs = 0;
    this.lastError = null;
    this.halfOpenProbeInFlight = false;
  }

  public recordFailure(err?: unknown): void {
    const msg = err instanceof Error ? err.message : String(err || 'Upstream error');
    this.lastError = msg.slice(0, 200);
    this.consecutiveFailures += 1;
    this.halfOpenProbeInFlight = false;

    if (this.state === 'HALF_OPEN' || this.consecutiveFailures >= this.failureThreshold) {
      this.state = 'OPEN';
      this.totalTrips += 1;
      this.nextAttemptMs = Date.now() + this.resetTimeoutMs;
    }
  }

  public async execute<T>(
    fn: () => Promise<T>,
    options?: { shouldCountFailure?: (err: unknown) => boolean }
  ): Promise<T> {
    const effective = this.getState();
    if (effective === 'OPEN') {
      const retrySec = Math.max(1, Math.ceil((this.nextAttemptMs - Date.now()) / 1000));
      throw new CircuitBreakerOpenError(this.name, retrySec);
    }

    if (effective === 'HALF_OPEN') {
      if (this.halfOpenProbeInFlight) {
        throw new CircuitBreakerOpenError(this.name, 1);
      }
      this.state = 'HALF_OPEN';
      this.halfOpenProbeInFlight = true;
    }

    try {
      const result = await fn();
      this.recordSuccess();
      return result;
    } catch (err) {
      const counts = options?.shouldCountFailure ? options.shouldCountFailure(err) : true;
      if (counts) {
        this.recordFailure(err);
      } else {
        this.halfOpenProbeInFlight = false;
      }
      throw err;
    }
  }
}

export function getAllCircuitBreakerSnapshots(): CircuitBreakerSnapshot[] {
  return Array.from(breakerRegistry.values()).map((b) => b.getSnapshot());
}
