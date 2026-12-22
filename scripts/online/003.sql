-- Keep the credential a browser last proved to hold until it confirms the rotated one.
ALTER TABLE sessions ADD COLUMN previous TEXT;
CREATE INDEX session_previous ON sessions(previous) WHERE previous IS NOT NULL;
PRAGMA user_version=3;
