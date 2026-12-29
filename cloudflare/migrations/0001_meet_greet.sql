CREATE TABLE meet_greet_2027 (
  id             TEXT PRIMARY KEY,
  created_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  name           TEXT NOT NULL,
  gender         TEXT NOT NULL,
  email          TEXT NOT NULL,
  phone          TEXT NOT NULL,
  travel_from    TEXT NOT NULL,
  travel_mode    TEXT NOT NULL,
  diet           TEXT NOT NULL,
  children       INTEGER NOT NULL,
  nri_tdp_member TEXT NOT NULL
);
