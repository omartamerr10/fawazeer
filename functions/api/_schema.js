/* The whole database. The first request to an empty database creates it, so there is nothing to run by hand. */
export const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, name TEXT NOT NULL, key TEXT NOT NULL UNIQUE, salt TEXT NOT NULL, pass TEXT NOT NULL, rec TEXT NOT NULL, made INTEGER NOT NULL, hidden INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS sessions (hash TEXT PRIMARY KEY, uid INTEGER NOT NULL, until INTEGER NOT NULL) WITHOUT ROWID`,
  `CREATE INDEX IF NOT EXISTS sessions_uid ON sessions (uid)`,
  `CREATE TABLE IF NOT EXISTS days (uid INTEGER NOT NULL, lang TEXT NOT NULL, day INTEGER NOT NULL, res TEXT NOT NULL, ms INTEGER, ranked INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (uid, lang, day)) WITHOUT ROWID`,
  `CREATE TABLE IF NOT EXISTS board (lang TEXT NOT NULL, period TEXT NOT NULL, uid INTEGER NOT NULL, pts INTEGER NOT NULL, days INTEGER NOT NULL, ms INTEGER NOT NULL, PRIMARY KEY (lang, period, uid)) WITHOUT ROWID`,
  `CREATE INDEX IF NOT EXISTS board_top ON board (lang, period, pts DESC, ms)`,
  `CREATE INDEX IF NOT EXISTS board_uid ON board (uid)`,
  `CREATE TABLE IF NOT EXISTS saves (uid INTEGER NOT NULL, lang TEXT NOT NULL, data TEXT NOT NULL, PRIMARY KEY (uid, lang)) WITHOUT ROWID`,
  `CREATE TABLE IF NOT EXISTS groups (id INTEGER PRIMARY KEY, code TEXT NOT NULL UNIQUE, name TEXT NOT NULL, owner INTEGER NOT NULL, made INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS members (gid INTEGER NOT NULL, uid INTEGER NOT NULL, PRIMARY KEY (gid, uid)) WITHOUT ROWID`,
  `CREATE INDEX IF NOT EXISTS members_uid ON members (uid)`,
  `CREATE TABLE IF NOT EXISTS codes (k TEXT PRIMARY KEY, email TEXT NOT NULL, hash TEXT NOT NULL, tries INTEGER NOT NULL, until INTEGER NOT NULL) WITHOUT ROWID`,
  `CREATE TABLE IF NOT EXISTS asks (id INTEGER PRIMARY KEY, lang TEXT NOT NULL, k TEXT NOT NULL UNIQUE, q TEXT NOT NULL, a TEXT NOT NULL, w TEXT NOT NULL, by TEXT NOT NULL, st INTEGER NOT NULL DEFAULT 0, made INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS asks_st ON asks (st, lang, id)`,
  `CREATE TABLE IF NOT EXISTS mods (uid INTEGER PRIMARY KEY, claim TEXT NOT NULL UNIQUE)`,
  `CREATE TABLE IF NOT EXISTS hits (k TEXT PRIMARY KEY, n INTEGER NOT NULL, until INTEGER NOT NULL) WITHOUT ROWID`
];
/* Added after the first release. Each one fails harmlessly when it is already there. ekey is the email with the tricks removed (dots and +tags in Gmail), so one inbox is one account. */
export const LATER = [
  "ALTER TABLE users ADD COLUMN email TEXT",
  "ALTER TABLE users ADD COLUMN ekey TEXT",
  "CREATE UNIQUE INDEX IF NOT EXISTS users_ekey ON users (ekey)"
];
