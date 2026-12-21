-- Bind this installation to its pseudonym and checkpoint key, even between games.
CREATE TABLE installation (
 id INTEGER PRIMARY KEY CHECK(id=1), proof BLOB NOT NULL CHECK(length(proof)=32)
) STRICT;
CREATE INDEX rival_history ON results(rival);
CREATE INDEX session_expiry ON sessions(expires);
CREATE INDEX assertion_expiry ON assertions(expires);
PRAGMA user_version=2;
