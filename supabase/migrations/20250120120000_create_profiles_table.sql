/*
# Create Profiles Table and Authentication Setup
This migration creates the profiles table and sets up automatic profile creation when users register.

## Query Description: 
This operation creates a new profiles table linked to Supabase Auth and implements automatic profile creation. This is a safe initial setup that adds new database structures without affecting existing data. No backup is required as this only creates new tables and triggers.

## Metadata:
- Schema-Category: "Safe"
- Impact-Level: "Low"
- Requires-Backup: false
- Reversible: true

## Structure Details:
- Creates profiles table with id, full_name, avatar_url, created_at columns
- Links profiles.id to auth.users.id via foreign key
- Adds RLS policies for user profile access
- Creates trigger for automatic profile creation

## Security Implications:
- RLS Status: Enabled
- Policy Changes: Yes (new policies for profiles table)
- Auth Requirements: Users can only access their own profiles

## Performance Impact:
- Indexes: Primary key on profiles.id
- Triggers: Added trigger on auth.users for profile creation
- Estimated Impact: Minimal performance impact, only affects new user registrations
*/

-- Create profiles table
CREATE TABLE public.profiles (
    id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
    full_name TEXT,
    avatar_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Users can view their own profile"
    ON public.profiles FOR SELECT
    USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile"
    ON public.profiles FOR UPDATE
    USING (auth.uid() = id);

CREATE POLICY "Users can insert their own profile"
    ON public.profiles FOR INSERT
    WITH CHECK (auth.uid() = id);

-- Create function to handle new user profile creation
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, full_name, avatar_url)
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
        COALESCE(NEW.raw_user_meta_data->>'avatar_url', '')
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger to automatically create profile on user signup
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
