-- Migration script to add status column to order_details
-- Run this in your PostgreSQL database

ALTER TABLE order_details ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'PENDING';

-- Update existing rows to have PENDING status
UPDATE order_details SET status = 'PENDING' WHERE status IS NULL;
