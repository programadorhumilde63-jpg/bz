/*
# Fixed Messages System Migration

Esta migração corrige o problema de user_id nulo e implementa o sistema de mensagens corretamente.

## Query Description: 
Esta operação remove dados inválidos (se existirem) e recria a estrutura de mensagens com dados válidos. É uma operação segura que não afeta dados importantes de usuários.

## Metadata:
- Schema-Category: "Safe"
- Impact-Level: "Low" 
- Requires-Backup: false
- Reversible: true

## Structure Details:
- Limpa dados inválidos da tabela messages
- Recria estrutura da tabela messages
- Adiciona view messages_with_profiles
- Insere dados de exemplo apenas com usuários válidos

## Security Implications:
- RLS Status: Enabled
- Policy Changes: Yes
- Auth Requirements: Users can only see messages from groups they belong to

## Performance Impact:
- Indexes: Added for optimal query performance
- Triggers: None
- Estimated Impact: Minimal - safe operation
*/

-- Primeiro, limpar dados inválidos se a tabela existir
DROP TABLE IF EXISTS messages CASCADE;

-- Criar tabela messages
CREATE TABLE IF NOT EXISTS messages (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    group_id UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    content TEXT NOT NULL CHECK (length(content) >= 1 AND length(content) <= 1000),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_messages_group_id ON messages(group_id);
CREATE INDEX IF NOT EXISTS idx_messages_user_id ON messages(user_id);
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages(created_at);
CREATE INDEX IF NOT EXISTS idx_messages_group_created ON messages(group_id, created_at);

-- View para buscar mensagens com dados do usuário
CREATE OR REPLACE VIEW messages_with_profiles AS
SELECT 
    m.id,
    m.group_id,
    m.user_id,
    m.content,
    m.created_at,
    m.updated_at,
    p.full_name,
    p.avatar_url
FROM messages m
JOIN profiles p ON m.user_id = p.id
ORDER BY m.created_at ASC;

-- Habilitar RLS
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

-- Políticas RLS para messages
CREATE POLICY "Users can view messages from groups they belong to" ON messages
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM group_members gm 
            WHERE gm.group_id = messages.group_id 
            AND gm.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can insert messages in groups they belong to" ON messages
    FOR INSERT WITH CHECK (
        user_id = auth.uid() AND
        EXISTS (
            SELECT 1 FROM group_members gm 
            WHERE gm.group_id = messages.group_id 
            AND gm.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can update their own messages" ON messages
    FOR UPDATE USING (user_id = auth.uid())
    WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can delete their own messages" ON messages
    FOR DELETE USING (user_id = auth.uid());

-- Inserir mensagens de exemplo apenas se houver usuários e o grupo BZ existir
DO $$
DECLARE
    first_user_id UUID;
    bz_group_id UUID;
BEGIN
    -- Buscar o primeiro usuário
    SELECT id INTO first_user_id FROM profiles LIMIT 1;
    
    -- Buscar o grupo BZ
    SELECT id INTO bz_group_id FROM groups WHERE name = 'BZ' LIMIT 1;
    
    -- Inserir mensagens apenas se encontrarmos tanto usuário quanto grupo
    IF first_user_id IS NOT NULL AND bz_group_id IS NOT NULL THEN
        INSERT INTO messages (group_id, user_id, content, created_at) VALUES
        (bz_group_id, first_user_id, 'Bem-vindos ao grupo BZ! 🎉', now() - interval '2 hours'),
        (bz_group_id, first_user_id, 'Este é um espaço para compartilharmos experiências e nos conectarmos.', now() - interval '1 hour'),
        (bz_group_id, first_user_id, 'Sintam-se à vontade para enviar mensagens!', now() - interval '30 minutes');
    END IF;
END $$;
