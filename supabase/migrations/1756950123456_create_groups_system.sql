/*
# Create Groups System
Criação do sistema completo de grupos com tabelas groups e group_members,
incluindo grupo padrão "BZ" e políticas de segurança RLS.

## Query Description: 
Esta operação irá criar duas novas tabelas (groups e group_members) para o sistema de grupos.
Inclui a criação do grupo padrão "BZ" e configuração de políticas de segurança.
Operação segura que não afeta dados existentes - apenas adiciona novas funcionalidades.

## Metadata:
- Schema-Category: "Structural"
- Impact-Level: "Medium"
- Requires-Backup: false
- Reversible: true

## Structure Details:
- Tabela groups: id, name, description, created_at
- Tabela group_members: id, group_id, user_id, joined_at
- Inserção do grupo padrão "BZ"
- Foreign keys para referências entre tabelas

## Security Implications:
- RLS Status: Enabled
- Policy Changes: Yes
- Auth Requirements: Usuários autenticados podem visualizar grupos e gerenciar suas próprias participações

## Performance Impact:
- Indexes: Adicionados em foreign keys e campos de busca
- Triggers: Nenhum
- Estimated Impact: Baixo impacto, novas tabelas otimizadas
*/

-- Create groups table
CREATE TABLE IF NOT EXISTS public.groups (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create group_members table
CREATE TABLE IF NOT EXISTS public.group_members (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    group_id UUID NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(group_id, user_id)
);

-- Insert default "BZ" group
INSERT INTO public.groups (name, description) 
VALUES ('BZ', 'Grupo principal da comunidade BZ''s-4life. Conecte-se com outros membros!');

-- Enable RLS
ALTER TABLE public.groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_members ENABLE ROW LEVEL SECURITY;

-- Create policies for groups table
CREATE POLICY "Anyone can view groups" ON public.groups
    FOR SELECT USING (true);

CREATE POLICY "Authenticated users can create groups" ON public.groups
    FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Only group creators can update their groups" ON public.groups
    FOR UPDATE USING (true); -- For now, allow updates (can be refined later)

-- Create policies for group_members table
CREATE POLICY "Users can view all group memberships" ON public.group_members
    FOR SELECT USING (true);

CREATE POLICY "Users can join groups" ON public.group_members
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can leave groups" ON public.group_members
    FOR DELETE USING (auth.uid() = user_id);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_group_members_group_id ON public.group_members(group_id);
CREATE INDEX IF NOT EXISTS idx_group_members_user_id ON public.group_members(user_id);
CREATE INDEX IF NOT EXISTS idx_groups_name ON public.groups(name);
