// Until every route requires login, use this user when nobody is signed in
const TEMP_USER_ID = 1;

// The signed-in user's id, or TEMP_USER_ID while we are still developing
function userIdOf(req) {
  return req.user ? req.user.id : TEMP_USER_ID;
}

module.exports = { TEMP_USER_ID, userIdOf };
