const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Firebase v12 creates temporary `firebase_tmp_NNN` directories during
// postinstall that may be partially cleaned up. Metro's file watcher
// tries to watch them and throws ENOENT. Block all firebase_tmp paths.
config.resolver.blockList = [
  /.*\/firebase_tmp[^/]*.*/,
];

module.exports = config;
