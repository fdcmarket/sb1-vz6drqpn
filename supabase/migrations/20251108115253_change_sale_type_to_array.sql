/*
  # Change sale_type to Array Type
  
  1. Changes
    - Alter `listings` table to change `sale_type` from single value to array
    - Add constraint to ensure array is not empty
    - Update existing data to convert single values to arrays
  
  2. Data Migration
    - Convert existing 'sell_now' values to ['sell_now']
    - Convert existing 'consignment' values to ['consignment']
  
  3. Notes
    - This allows listings to have multiple sale types
    - Users can select both "Jual Lepas" and "Titip Pemeliharaan"
*/

-- Step 1: Add a temporary new column
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'listings' AND column_name = 'sale_type_new'
  ) THEN
    ALTER TABLE listings ADD COLUMN sale_type_new text[];
  END IF;
END $$;

-- Step 2: Migrate data from old column to new column
UPDATE listings 
SET sale_type_new = ARRAY[sale_type::text]
WHERE sale_type_new IS NULL;

-- Step 3: Drop the old column
ALTER TABLE listings DROP COLUMN IF EXISTS sale_type;

-- Step 4: Rename the new column to the original name
ALTER TABLE listings RENAME COLUMN sale_type_new TO sale_type;

-- Step 5: Add NOT NULL constraint
ALTER TABLE listings ALTER COLUMN sale_type SET NOT NULL;

-- Step 6: Add check constraint to ensure array is not empty
ALTER TABLE listings DROP CONSTRAINT IF EXISTS sale_type_not_empty;
ALTER TABLE listings ADD CONSTRAINT sale_type_not_empty 
  CHECK (array_length(sale_type, 1) > 0);

-- Step 7: Add check constraint to ensure only valid values
ALTER TABLE listings DROP CONSTRAINT IF EXISTS sale_type_valid_values;
ALTER TABLE listings ADD CONSTRAINT sale_type_valid_values
  CHECK (
    sale_type <@ ARRAY['sell_now', 'consignment']::text[]
  );