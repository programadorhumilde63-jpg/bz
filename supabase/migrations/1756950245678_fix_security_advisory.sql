/*
# Fix Security Advisory - Remove SECURITY DEFINER View

This operation fixes the critical security advisory by removing the SECURITY DEFINER property from the messages view.

## Query Description: 
Removes the potentially unsafe SECURITY DEFINER view and recreates it as a regular view. This ensures proper RLS enforcement and eliminates the security risk while maintaining functionality.

## Metadata:
- Schema-Category: "Safe"
- Impact-Level: "Low"
- Requires-Backup: false
- Reversible: true

## Structure Details:
- Recreates messages_with_profiles view without SECURITY DEFINER
- Maintains same functionality with proper security

## Security Implications:
- RLS Status: Enabled
- Policy Changes: No
- Auth Requirements: No changes

## Performance Impact:
- Indexes: No changes
- Triggers: No changes
- Estimated Impact: No performance impact
*/

-- Drop the existing view with SECURITY DEFINER
DROP VIEW IF EXISTS messages_with_profiles;

-- Recreate the view without SECURITY DEFINER (default is SECURITY INVOKER)
CREATE VIEW messages_with_profiles AS
SELECT 
  m.id,
  m.group_id,
  m.user_id,
  m.content,
  m.created_at,
  p.full_name,
  p.avatar_url
FROM messages m
JOIN profiles p ON m.user_id = p.id;

-- Grant appropriate permissions
GRANT SELECT ON messages_with_profiles TO authenticated;
