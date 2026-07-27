import { describe, expect, it } from 'vitest';
import { isNewerVersion } from './githubReleaseApi';

describe('isNewerVersion', () => {
  it('detects a newer patch/minor/major version', () => {
    expect(isNewerVersion('0.1.0', '0.1.1')).toBe(true);
    expect(isNewerVersion('0.1.0', '0.2.0')).toBe(true);
    expect(isNewerVersion('0.1.0', '1.0.0')).toBe(true);
  });

  it('returns false when the current version is already up to date or newer', () => {
    expect(isNewerVersion('0.1.0', '0.1.0')).toBe(false);
    expect(isNewerVersion('1.0.0', '0.9.9')).toBe(false);
  });

  it('ignores a leading "v" on either side', () => {
    expect(isNewerVersion('v0.1.0', 'v0.2.0')).toBe(true);
  });

  it('treats missing/non-numeric segments as 0', () => {
    expect(isNewerVersion('0.1', '0.1.1')).toBe(true);
    expect(isNewerVersion('', '0.0.1')).toBe(true);
  });
});
