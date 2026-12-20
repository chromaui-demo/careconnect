// Expo Router 57 uses query-string 7, which expects a callable CommonJS export.
// The patched decoder is ESM. Remove this adapter when the router migrates.
module.exports = require('decode-uri-component').default;
