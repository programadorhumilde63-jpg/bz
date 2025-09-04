/*
# Fix Security Definer View
Remove SECURITY DEFINER from messages_with_profiles view to resolve critical security advisory.

## Query Description:
This operation will recreate the messages_with_profiles view without SECURITY DEFINER property.
This fixes the critical security advisory while maintaining the same functionality.
No data loss will occur as this only affects the view definition, not the underlying tables.

## Metadata:
- Schema-Category: "Safe"
- Impact-Level: "Low"
- Requires-Backup: false
- Reversible: true

## Structure Details:
- Recreates messages_with_profiles view without SECURITY DEFINER
- Maintains all existing functionality and data access

## Security Implications:
- RLS Status: Enabled on underlying tables
- Policy Changes: No
- Auth Requirements: No changes to authentication requirements

## Performance Impact:
- Indexes: No changes
- Triggers: No changes
- Estimated Impact: No performance impact
*/

-- Drop the existing view with SECURITY DEFINER
DROP VIEW IF EXISTS messages_with_profiles;

-- Recreate the view without SECURITY DEFINER (uses SECURITY INVOKER by default)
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
INNER JOIN profiles p ON m.user_id = p.id
ORDER BY m.created_at ASC;

-- Grant necessary permissions
GRANT SELECT ON messages_with_profiles TO authenticated;
GRANT SELECT ON messages_with_profiles TO anon;
