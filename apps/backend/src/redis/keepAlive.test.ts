import { describe, expect, it, vi } from 'vitest';
import { createRedisKeepAlive } from './keepAlive';

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

function setup(ping: () => Promise<unknown>) {
  let now = 1_000_000;
  const warn = vi.fn();
  const touch = createRedisKeepAlive({ ping }, { intervalMs: WEEK_MS, now: () => now, warn });
  return {
    touch,
    warn,
    advance(ms: number) {
      now += ms;
    },
  };
}

const flush = () => new Promise((resolve) => setImmediate(resolve));

describe('createRedisKeepAlive', () => {
  it('pings on the first touch, then not again within the interval', async () => {
    const ping = vi.fn().mockResolvedValue('PONG');
    const { touch, advance } = setup(ping);

    touch();
    await flush();
    advance(WEEK_MS - 1);
    touch();
    await flush();

    expect(ping).toHaveBeenCalledTimes(1);
  });

  it('pings again once the interval has passed', async () => {
    const ping = vi.fn().mockResolvedValue('PONG');
    const { touch, advance } = setup(ping);

    touch();
    await flush();
    advance(WEEK_MS);
    touch();
    await flush();

    expect(ping).toHaveBeenCalledTimes(2);
  });

  it('does not stack a second ping while one is in flight', async () => {
    let resolvePing: (v: string) => void = () => {};
    const ping = vi.fn(() => new Promise<string>((r) => (resolvePing = r)));
    const { touch } = setup(ping);

    touch();
    touch();
    resolvePing('PONG');
    await flush();

    expect(ping).toHaveBeenCalledTimes(1);
  });

  it('retries on the next touch after a failed ping, and warns instead of throwing', async () => {
    const ping = vi.fn().mockRejectedValueOnce(new Error('fetch failed')).mockResolvedValue('PONG');
    const { touch, warn, advance } = setup(ping);

    expect(() => touch()).not.toThrow();
    await flush();
    expect(warn).toHaveBeenCalledTimes(1);

    advance(5 * 60 * 1000);
    touch();
    await flush();

    expect(ping).toHaveBeenCalledTimes(2);
  });

  it('is a no-op without a Redis client', () => {
    const touch = createRedisKeepAlive(null, { intervalMs: WEEK_MS });
    expect(() => touch()).not.toThrow();
  });
});
