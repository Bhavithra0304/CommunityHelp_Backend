CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  name          VARCHAR(100)        NOT NULL,
  email         VARCHAR(255) UNIQUE NOT NULL,
  password_hash TEXT                NOT NULL,
  bio           TEXT                DEFAULT '',
  created_at    TIMESTAMPTZ         DEFAULT NOW()
);


CREATE TYPE urgency_level AS ENUM ('Low', 'Medium', 'High', 'Urgent');

CREATE TABLE IF NOT EXISTS help_requests (
  id             SERIAL PRIMARY KEY,
  user_id        INTEGER        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title          VARCHAR(200)   NOT NULL,
  category       VARCHAR(50)    NOT NULL,
  description    TEXT           NOT NULL,
  location       VARCHAR(150)   NOT NULL,
  urgency        urgency_level  NOT NULL DEFAULT 'Medium',
  contact_note   TEXT           DEFAULT '',
  created_at     TIMESTAMPTZ    DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_requests_category ON help_requests(category);
CREATE INDEX IF NOT EXISTS idx_requests_urgency  ON help_requests(urgency);
CREATE INDEX IF NOT EXISTS idx_requests_user     ON help_requests(user_id);


CREATE TABLE IF NOT EXISTS offers (
  id           SERIAL PRIMARY KEY,
  request_id   INTEGER      NOT NULL REFERENCES help_requests(id) ON DELETE CASCADE,
  volunteer_id INTEGER      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  message      TEXT         DEFAULT '',
  created_at   TIMESTAMPTZ  DEFAULT NOW(),
  UNIQUE (request_id, volunteer_id)   -- each volunteer can offer once per request
);

CREATE INDEX IF NOT EXISTS idx_offers_request   ON offers(request_id);
CREATE INDEX IF NOT EXISTS idx_offers_volunteer ON offers(volunteer_id);
