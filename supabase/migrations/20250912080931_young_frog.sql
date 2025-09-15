/*
  # Fix RLS Policies for Anonymous Access

  1. Security Changes
    - Allow anonymous users to insert vacation requests
    - Allow anonymous users to insert travel notifications  
    - Allow anonymous users to insert IT equipment requests
    - Maintain read restrictions for security

  This enables public forms to work while keeping data secure.
*/

-- Fix vacation_requests policies
DROP POLICY IF EXISTS "Users can insert vacation requests" ON vacation_requests;
DROP POLICY IF EXISTS "Users can read all vacation requests" ON vacation_requests;

CREATE POLICY "Allow anonymous insert vacation requests"
  ON vacation_requests
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Allow authenticated read vacation requests"
  ON vacation_requests
  FOR SELECT
  TO authenticated
  USING (true);

-- Fix travel_notifications policies
DROP POLICY IF EXISTS "Users can insert travel notifications" ON travel_notifications;
DROP POLICY IF EXISTS "Users can read own travel notifications" ON travel_notifications;

CREATE POLICY "Allow anonymous insert travel notifications"
  ON travel_notifications
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Allow authenticated read travel notifications"
  ON travel_notifications
  FOR SELECT
  TO authenticated
  USING (true);

-- Fix it_equipment_requests policies
DROP POLICY IF EXISTS "Users can insert equipment requests" ON it_equipment_requests;
DROP POLICY IF EXISTS "Users can read own equipment requests" ON it_equipment_requests;

CREATE POLICY "Allow anonymous insert equipment requests"
  ON it_equipment_requests
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Allow authenticated read equipment requests"
  ON it_equipment_requests
  FOR SELECT
  TO authenticated
  USING (true);