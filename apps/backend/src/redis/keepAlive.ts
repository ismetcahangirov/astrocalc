/**
 * Keeps a free-tier Upstash database from being deleted for inactivity.
 *
 * Upstash deletes a free database after 14 days without a single command —
 * not paused, deleted, along with its hostname and token. The API only talks to
 * Redis when a real user does something, so a quiet stretch with no users is
 * enough to lose it; that is what happened between July and December 2026.
 * The UptimeRobot monitor kept the Render instance awake the whole time, but
 * `/health` never touched Redis, so the monitor protected the server and not
 * the database behind it.
 *
 * The returned `touch()` is called from `/health`. It sends a `PING` when the
 * last successful one is older than `intervalMs` (a week in production — half
 * the deletion window), so the monitor's 5-minute knocks cost a handful of
 * commands a month rather than thousands. The ping is fire-and-forget: it never
 * delays or fails the health check, because Render restarts an instance whose
 * health check fails, and a restart would not bring a deleted database back.
 * A failed ping is not recorded as a success, so the next knock retries it.
 *
 * The timestamp lives in process memory, so a restart pings again on the first
 * knock — more often than weekly, never less.
 */
export interface Pingable {
  ping(): Promise<unknown>;
}

export interface RedisKeepAliveOptions {
  intervalMs: number;
  now?: () => number;
  warn?: (message: string, err: unknown) => void;
}

export function createRedisKeepAlive(
  redis: Pingable | null,
  { intervalMs, now = Date.now, warn = console.warn }: RedisKeepAliveOptions,
): () => void {
  let lastSuccess = Number.NEGATIVE_INFINITY;
  let inFlight = false;

  return function touch(): void {
    if (!redis || inFlight) return;
    const startedAt = now();
    if (startedAt - lastSuccess < intervalMs) return;

    inFlight = true;
    redis
      .ping()
      .then(() => {
        lastSuccess = startedAt;
      })
      .catch((err: unknown) => {
        warn('[redis] keep-alive PING failed — will retry on the next /health', err);
      })
      .finally(() => {
        inFlight = false;
      });
  };
}
