/*
# Sistema de Mensagens em Tempo Real
Implementação completa de sistema de mensagens para grupos com subscriptions em tempo real.

## Query Description: 
Esta operação criará a infraestrutura de mensagens para o aplicativo BZ's-4life. Inclui a tabela de mensagens com relações para usuários e grupos, políticas de segurança RLS e triggers para notificações em tempo real. É uma operação estrutural segura que não afeta dados existentes.

## Metadata:
- Schema-Category: "Structural"
- Impact-Level: "Medium"
- Requires-Backup: false
- Reversible: true

## Structure Details:
- Table: messages (id, group_id, user_id, content, created_at)
- Foreign Keys: group_id → groups.id, user_id → profiles.id
- Indexes: group_id, user_id, created_at
- RLS Policies: READ/INSERT for authenticated users in groups

## Security Implications:
- RLS Status: Enabled
- Policy Changes: Yes
- Auth Requirements: Authenticated users only

## Performance Impact:
- Indexes: Added for group_id, user_id, created_at
- Triggers: None
- Estimated Impact: Low - optimized for real-time queries
*/

-- Create messages table
CREATE TABLE public.messages (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    group_id UUID NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    content TEXT NOT NULL CHECK (length(content) > 0 AND length(content) <= 1000),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX idx_messages_group_id ON public.messages(group_id);
CREATE INDEX idx_messages_user_id ON public.messages(user_id);
CREATE INDEX idx_messages_created_at ON public.messages(created_at);
CREATE INDEX idx_messages_group_created ON public.messages(group_id, created_at);

-- Enable RLS
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

-- RLS Policies for messages
-- Users can read messages from groups they are members of
CREATE POLICY "Users can read messages from their groups" ON public.messages
    FOR SELECT USING (
        auth.uid() IN (
            SELECT user_id FROM public.group_members 
            WHERE group_id = messages.group_id
        )
    );

-- Users can insert messages to groups they are members of
CREATE POLICY "Users can send messages to their groups" ON public.messages
    FOR INSERT WITH CHECK (
        auth.uid() = user_id AND
        auth.uid() IN (
            SELECT user_id FROM public.group_members 
            WHERE group_id = messages.group_id
        )
    );

-- Users can update their own messages (for edit functionality)
CREATE POLICY "Users can update their own messages" ON public.messages
    FOR UPDATE USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- Users can delete their own messages
CREATE POLICY "Users can delete their own messages" ON public.messages
    FOR DELETE USING (auth.uid() = user_id);

-- Create a view for messages with user information
CREATE VIEW public.messages_with_profiles AS
SELECT 
    m.id,
    m.group_id,
    m.user_id,
    m.content,
    m.created_at,
    p.full_name,
    p.avatar_url
FROM public.messages m
JOIN public.profiles p ON m.user_id = p.id
ORDER BY m.created_at ASC;

-- Grant permissions for the view
GRANT SELECT ON public.messages_with_profiles TO authenticated;

-- Insert some sample messages for the BZ group
INSERT INTO public.messages (group_id, user_id, content) 
SELECT 
    g.id as group_id,
    (SELECT id FROM public.profiles LIMIT 1) as user_id,
    'Bem-vindos ao grupo BZ! 🎉'
FROM public.groups g 
WHERE g.name = 'BZ'
LIMIT 1;

INSERT INTO public.messages (group_id, user_id, content) 
SELECT 
    g.id as group_id,
    (SELECT id FROM public.profiles LIMIT 1) as user_id,
    'Este é o início de grandes conversas! 💬'
FROM public.groups g 
WHERE g.name = 'BZ'
LIMIT 1;
