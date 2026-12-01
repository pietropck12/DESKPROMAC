const VERSION_CACHE_MS = 5 * 60 * 1000;
const FETCH_TIMEOUT_MS = 8 * 1000;

let currentVersion;
let pendingLookup;

async function resolveWhatsAppWebVersion(baileys) {
  if (currentVersion?.expiresAt > Date.now()) {
    return currentVersion.version;
  }
  if (!pendingLookup) {
    pendingLookup = (async () => {
      try {
        const result = await baileys.fetchLatestWaWebVersion({
          signal: AbortSignal.timeout(FETCH_TIMEOUT_MS)
        });
        const version = result?.version;
        if (result?.isLatest && Array.isArray(version) && version.length === 3 &&
            version.every((part) => Number.isSafeInteger(part) && part > 0)) {
          currentVersion = { version, expiresAt: Date.now() + VERSION_CACHE_MS };
          return version;
        }
      } catch {
        // Keep connecting with the last known or bundled version if lookup fails.
      }
      return currentVersion?.version ?? baileys.DEFAULT_CONNECTION_CONFIG?.version;
    })();
  }
  const lookup = pendingLookup;
  try {
    return await lookup;
  } finally {
    if (pendingLookup === lookup) pendingLookup = undefined;
  }
}

function invalidateWhatsAppWebVersion(version) {
  if (currentVersion && Array.isArray(version) && currentVersion.version.join(".") === version.join(".")) {
    currentVersion = undefined;
  }
}

module.exports = { resolveWhatsAppWebVersion, invalidateWhatsAppWebVersion };
