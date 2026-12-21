// Native runtime fingerprint settings for runtimeVersion policy "fingerprint" (app.json).
// Expo's default preset plus GitIgnore: this project commits no ios/ or android/ folder,
// so .gitignore never changes the native app and editing it must not move the runtime.
const { DEFAULT_SOURCE_SKIPS, SourceSkips } = require('expo/fingerprint');

/** @type {import('expo/fingerprint').Config} */
module.exports = {
  sourceSkips: DEFAULT_SOURCE_SKIPS | SourceSkips.GitIgnore,
};
