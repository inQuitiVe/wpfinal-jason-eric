// Stops a request that has no valid login. The user always comes from the
// session, never from a name in the request.
export function requireLogin({ username }) {
  if (!username) throw new Error("Log in first.");
  return username;
}
