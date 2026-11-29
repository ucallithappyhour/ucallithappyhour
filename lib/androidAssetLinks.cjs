const config = require('../android/app-link-config.json');

/** Build the website-to-Android trust statement from actual signing certificates. */
function buildAndroidAssetLinks(fingerprints = config.sha256Fingerprints) {
  if (!Array.isArray(fingerprints)) {
    throw new TypeError('Android signing fingerprints must be an array.');
  }

  const normalized = fingerprints.map((value) => {
    if (typeof value !== 'string') throw new TypeError('Invalid Android signing fingerprint.');
    const trimmed = value.trim();
    if (!/^(?:[a-fA-F0-9]{64}|(?:[a-fA-F0-9]{2}:){31}[a-fA-F0-9]{2})$/.test(trimmed)) {
      throw new TypeError('Android signing fingerprints must be SHA-256 certificate digests.');
    }
    return trimmed.replace(/:/g, '').toUpperCase().match(/.{2}/g).join(':');
  });

  // Until Play App Signing provides the real certificate, grant no app ownership.
  if (normalized.length === 0) return [];
  return [{
    relation: ['delegate_permission/common.handle_all_urls'],
    target: {
      namespace: 'android_app',
      package_name: config.packageName,
      sha256_cert_fingerprints: [...new Set(normalized)]
    }
  }];
}

module.exports = { buildAndroidAssetLinks };
