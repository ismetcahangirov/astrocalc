/**
 * Update-check (#113): polls the public GitHub Releases API directly (no
 * auth, no backend involvement) for the latest APK build, so a sideloaded
 * install can prompt the user to grab the newer one. `mobile-release.yml`
 * tags each release `v<expo.version>` and attaches a single `.apk` asset —
 * both assumptions are load-bearing here.
 */
const GITHUB_REPO = 'ismetcahangirov/astrocalc';
const LATEST_RELEASE_URL = `https://api.github.com/repos/${GITHUB_REPO}/releases/latest`;

export interface LatestRelease {
  version: string;
  htmlUrl: string;
  apkUrl: string | null;
}

/** Parses `x.y.z` into a tuple; missing/non-numeric segments count as 0. */
function parseVersion(version: string): [number, number, number] {
  const parts = version
    .replace(/^v/i, '')
    .split('.')
    .map((part) => Number.parseInt(part, 10));
  return [parts[0] || 0, parts[1] || 0, parts[2] || 0];
}

export function isNewerVersion(current: string, latest: string): boolean {
  const a = parseVersion(current);
  const b = parseVersion(latest);
  for (let i = 0; i < 3; i++) {
    if (b[i] > a[i]) return true;
    if (b[i] < a[i]) return false;
  }
  return false;
}

/** Returns `null` on any network/parse failure — this check is best-effort. */
export async function fetchLatestRelease(): Promise<LatestRelease | null> {
  try {
    const res = await fetch(LATEST_RELEASE_URL, {
      headers: { Accept: 'application/vnd.github+json' },
    });
    if (!res.ok) return null;

    const data = (await res.json()) as {
      tag_name?: string;
      html_url?: string;
      assets?: { browser_download_url: string; name: string }[];
    };
    if (!data.tag_name) return null;

    const apkAsset = data.assets?.find((asset) => asset.name.endsWith('.apk'));
    return {
      version: data.tag_name.replace(/^v/i, ''),
      htmlUrl: data.html_url ?? `https://github.com/${GITHUB_REPO}/releases/latest`,
      apkUrl: apkAsset?.browser_download_url ?? null,
    };
  } catch {
    return null;
  }
}
