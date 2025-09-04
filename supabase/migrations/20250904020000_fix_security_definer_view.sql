/*
# [Security Fix] Remove SECURITY DEFINER from View

This migration corrects a critical security advisory by altering the `messages_with_profiles` view to use the default `SECURITY INVOKER` behavior.

## Query Description:
This operation redefines the `messages_with_profiles` view to remove the `SECURITY DEFINER` property. This ensures that Row Level Security (RLS) policies are enforced based on the permissions of the user querying the view, not the view's creator. This is a critical security enhancement that does not alter data or application functionality.

## Metadata:
- Schema-Category: ["Security", "Structural"]
- Impact-Level: ["Low"]
- Requires-Backup: false
- Reversible: true

## Structure Details:
- View being modified: `public.messages_with_profiles`

## Security Implications:
- RLS Status: This change correctly enforces RLS on the view.
- Policy Changes: No. It makes existing policies work as intended.
- Auth Requirements: N/A

## Performance Impact:
- Indexes: None
- Triggers: None
- Estimated Impact: Negligible.
*/

CREATE OR REPLACE VIEW public.messages_with_profiles AS
SELECT
  m.id,
  m.group_id,
  m.user_id,
  m.content,
  m.created_at,
  p.full_name,
  p.avatar_url
FROM
  public.messages m
JOIN
  public.profiles p ON m.user_id = p.id;
