'use strict';

/** Pulls the token out of an `Authorization: Bearer <token>` header, or null. */
function bearerToken(request) {
  const auth = request.headers.authorization || '';
  return auth.startsWith('Bearer ') ? auth.slice(7) : null;
}

module.exports = { bearerToken };
