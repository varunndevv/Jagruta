  -- Enable pgvector for AI semantic search
  CREATE EXTENSION IF NOT EXISTS vector;

  -- 1. Constituencies
  CREATE TABLE constituencies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    level TEXT NOT NULL, -- 'ward', 'assembly', 'parliament'
    pincode_ranges TEXT[],
    geojson_ref TEXT,
    parent_id UUID REFERENCES constituencies(id)
  );

  -- 2. Politicians
  CREATE TABLE politicians (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    level TEXT NOT NULL,
    constituency_id UUID REFERENCES constituencies(id),
    party TEXT NOT NULL,
    photo_url TEXT,
    performance_score NUMERIC
  );

  -- 3. Affidavits
  CREATE TABLE affidavits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    politician_id UUID REFERENCES politicians(id),
    election_year INT NOT NULL,
    criminal_cases INT DEFAULT 0,
    total_assets TEXT
  );

  -- 4. Criminal Cases
  CREATE TABLE criminal_cases (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    politician_id UUID REFERENCES politicians(id),
    case_type TEXT,
    court TEXT,
    filed_date DATE,
    current_status TEXT
  );

  -- 5. Attendance Records
  CREATE TABLE attendance_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    politician_id UUID REFERENCES politicians(id),
    session TEXT,
    days_present INT,
    days_total INT,
    questions_asked INT
  );

  -- 6. Bills Voted
  CREATE TABLE bills_voted (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    politician_id UUID REFERENCES politicians(id),
    bill_name TEXT,
    vote_cast TEXT, -- 'YES', 'NO', 'ABSTAIN'
    session_date DATE
  );

  -- 7. Manifesto Promises
  CREATE TABLE manifesto_promises (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    party TEXT NOT NULL,
    promise_text TEXT NOT NULL,
    category TEXT,
    status TEXT, -- 'fulfilled', 'in-progress', 'broken', 'not-started'
    evidence_url TEXT
  );

  -- 8. Candidates
  CREATE TABLE candidates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    party TEXT NOT NULL,
    constituency_id UUID REFERENCES constituencies(id),
    election_year INT NOT NULL,
    affidavit_url TEXT
  );

  -- 9. Election Results
  CREATE TABLE election_results (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    constituency_id UUID REFERENCES constituencies(id),
    year INT NOT NULL,
    election_type TEXT NOT NULL,
    candidate_id UUID REFERENCES candidates(id),
    votes INT,
    winner BOOLEAN DEFAULT FALSE
  );

  -- 10. Elections Calendar
  CREATE TABLE elections_calendar (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    constituency_id UUID REFERENCES constituencies(id),
    election_type TEXT NOT NULL,
    nomination_date DATE,
    voting_date DATE,
    result_date DATE
  );

  -- 11. AI Embeddings Table (for LangChain/pgvector RAG)
  CREATE TABLE documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    content TEXT,
    metadata JSONB,
    embedding vector(1536) -- size depends on embedding model, 1536 for OpenAI/typical
  );
  