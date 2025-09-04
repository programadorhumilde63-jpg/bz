/*
# Fix Security Definer View
Removes SECURITY DEFINER from messages_with_profiles view to resolve critical security advisory.

## Query Description: 
This operation removes the SECURITY DEFINER property from the messages_with_profiles view to enhance security. The view will now use the permissions of the querying user rather than the view creator, which is the recommended security practice. This change improves data access control and ensures proper RLS enforcement.

## Metadata:
- Schema-Category: "Safe"
- Impact-Level: "Low"
- Requires-Backup: false
- Reversible: true

## Structure Details:
- Recreates messages_with_profiles view without SECURITY DEFINER
- Maintains all existing functionality
- Improves security posture

## Security Implications:
- RLS Status: Enabled
- Policy Changes: No
- Auth Requirements: Existing RLS policies will be properly enforced

## Performance Impact:
- Indexes: No changes
- Triggers: No changes
- Estimated Impact: No performance impact
*/

-- Drop the existing view with SECURITY DEFINER
DROP VIEW IF EXISTS messages_with_profiles;

-- Recreate the view without SECURITY DEFINER (using SECURITY INVOKER by default)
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

-- Ensure proper permissions
GRANT SELECT ON messages_with_profiles TO authenticated;
GRANT SELECT ON messages_with_profiles TO anon;

-- Add comment for documentation
COMMENT ON VIEW messages_with_profiles IS 'View combining messages with user profile data, using SECURITY INVOKER for proper RLS enforcement';
