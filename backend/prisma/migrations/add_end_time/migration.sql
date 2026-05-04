-- Add endTime field to Record and ParentSchedule
ALTER TABLE "Record" ADD COLUMN IF NOT EXISTS "endTime" TEXT;
ALTER TABLE "ParentSchedule" ADD COLUMN IF NOT EXISTS "endTime" TEXT;
