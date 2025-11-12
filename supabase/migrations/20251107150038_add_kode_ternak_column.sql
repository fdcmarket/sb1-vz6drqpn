/*
  # Add kode_ternak column to livestock table

  ## Changes
  1. Add kode_ternak column to livestock table
     - Type: text
     - Nullable: true (for existing data)
     - Will be populated with auto-generated codes

  ## Notes
  - Existing records will have null kode_ternak initially
  - New records can have kode_ternak assigned
*/

-- Add kode_ternak column to livestock table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'livestock' AND column_name = 'kode_ternak'
  ) THEN
    ALTER TABLE livestock ADD COLUMN kode_ternak text;
  END IF;
END $$;

-- Create index for kode_ternak for faster lookups
CREATE INDEX IF NOT EXISTS idx_livestock_kode_ternak ON livestock(kode_ternak);
