-- =========================================
-- GAUSHALA (COW SHELTER) DIRECTORY
-- Public directory of registered gaushalas.
-- Anyone authenticated can view; only admins can manage.
-- =========================================

CREATE TABLE IF NOT EXISTS gaushalas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  name_local TEXT,
  phone TEXT,
  email TEXT,
  address TEXT,
  district TEXT,
  state TEXT DEFAULT 'Chhattisgarh',
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  capacity INTEGER,
  current_count INTEGER DEFAULT 0,
  accepts_donations BOOLEAN DEFAULT TRUE,
  offers_adoption BOOLEAN DEFAULT TRUE,
  verified BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_gaushalas_district ON gaushalas(district);
CREATE INDEX IF NOT EXISTS idx_gaushalas_verified ON gaushalas(verified);

ALTER TABLE gaushalas ENABLE ROW LEVEL SECURITY;

-- Anyone authenticated can view gaushalas (public directory)
CREATE POLICY "Authenticated users can view gaushalas"
  ON gaushalas FOR SELECT
  USING (auth.uid() IS NOT NULL);

-- Only admins can insert/update/delete
CREATE POLICY "Admins can manage gaushalas"
  ON gaushalas FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
    )
  );

CREATE TRIGGER update_gaushalas_updated_at BEFORE UPDATE ON gaushalas
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
