-- Add is_elected flag to politicians table
ALTER TABLE politicians
ADD COLUMN is_elected BOOLEAN DEFAULT FALSE;

-- Create an index to quickly find elected officials
CREATE INDEX idx_politicians_is_elected ON politicians(is_elected);
