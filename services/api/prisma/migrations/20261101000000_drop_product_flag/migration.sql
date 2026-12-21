-- The catalogue is no longer split into sample/demo rows; drop the old flag.
ALTER TABLE "Product" DROP COLUMN IF EXISTS "isSample";
