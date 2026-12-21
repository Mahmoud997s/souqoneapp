#!/usr/bin/env node
/**
 * CI gate: computes the Expo runtime fingerprint for iOS and Android, prints
 * RUNTIME_FINGERPRINT_IOS=<hash> and RUNTIME_FINGERPRINT_ANDROID=<hash>,
 * appends them to GITHUB_STEP_SUMMARY when set, and fails if any source has
 * reason "bareGitIgnore".
 */
const fs = require('fs');
const { createFingerprintAsync } = require('expo/fingerprint');

const PLATFORMS = ['ios', 'android'];

async function main() {
  const lines = [];
  let failed = false;

  for (const platform of PLATFORMS) {
    const fingerprint = await createFingerprintAsync(process.cwd(), {
      platforms: [platform],
    });
    const line = `RUNTIME_FINGERPRINT_${platform.toUpperCase()}=${fingerprint.hash}`;
    console.log(line);
    lines.push(line);

    for (const source of fingerprint.sources) {
      if (Array.isArray(source.reasons) && source.reasons.includes('bareGitIgnore')) {
        const target = source.filePath || '.gitignore';
        console.error(`::error::[${platform}] runtime fingerprint includes ${target} (reason: bareGitIgnore)`);
        failed = true;
      }
    }
  }

  const summaryPath = process.env.GITHUB_STEP_SUMMARY;
  if (summaryPath) {
    fs.appendFileSync(summaryPath, `${lines.join('\n')}\n`, 'utf8');
  }

  process.exit(failed ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
