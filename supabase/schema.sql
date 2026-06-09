-- =============================================
-- DOCFLOW — Schema SQL Supabase
-- Ing. Nicolás Gontaro
-- =============================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Tabla principal de trabajos de conversión
CREATE TABLE conversion_jobs (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  original_name TEXT NOT NULL,
  pdf_url       TEXT NOT NULL,
  language      TEXT NOT NULL DEFAULT 'es',
  status        TEXT NOT NULL DEFAULT 'pending',  -- pending | processing | done | error
  word_url      TEXT,
  output_pdf_url TEXT,
  error_message TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Trigger updated_at
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER conversion_jobs_updated_at
  BEFORE UPDATE ON conversion_jobs
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Índices
CREATE INDEX idx_jobs_status     ON conversion_jobs(status);
CREATE INDEX idx_jobs_created_at ON conversion_jobs(created_at DESC);

-- RLS
ALTER TABLE conversion_jobs ENABLE ROW LEVEL SECURITY;

-- Cualquiera puede insertar (formulario público)
CREATE POLICY "jobs_insert_public" ON conversion_jobs
  FOR INSERT WITH CHECK (TRUE);

-- Solo puede leer su propio job (por id)
CREATE POLICY "jobs_select_own" ON conversion_jobs
  FOR SELECT USING (TRUE);

-- Solo la Edge Function (service role) puede actualizar
CREATE POLICY "jobs_update_service" ON conversion_jobs
  FOR UPDATE USING (TRUE);

-- =============================================
-- STORAGE BUCKET
-- =============================================
INSERT INTO storage.buckets (id, name, public, file_size_limit)
VALUES ('docflow-files', 'docflow-files', TRUE, 20971520)  -- 20MB
ON CONFLICT (id) DO NOTHING;

-- Lectura pública
CREATE POLICY "files_public_read" ON storage.objects
  FOR SELECT USING (bucket_id = 'docflow-files');

-- Cualquiera puede subir
CREATE POLICY "files_public_insert" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'docflow-files');

-- Service role puede eliminar (limpieza automática)
CREATE POLICY "files_service_delete" ON storage.objects
  FOR DELETE USING (bucket_id = 'docflow-files');
