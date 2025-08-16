-- Ensure contacts table exists and is properly configured
-- This migration ensures the contacts table is created if it doesn't exist

CREATE TABLE IF NOT EXISTS public.contacts (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id text NOT NULL REFERENCES public.users(user_id) ON DELETE CASCADE,
    name text NOT NULL,
    profession text NOT NULL CHECK (profession IN (
        'Legal Professionals', 'Financial Advisors', 'Property Inspectors', 
        'Real Estate Agent', 'Others'
    )),
    specification text,
    associated_property_id uuid REFERENCES public.properties(id) ON DELETE SET NULL,
    phone_number text,
    email text,
    website text,
    rating numeric(2,1) DEFAULT 0.0 CHECK (rating >= 0.0 AND rating <= 5.0),
    notes text,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Create indexes for contacts
CREATE INDEX IF NOT EXISTS contacts_user_id_idx ON public.contacts(user_id);
CREATE INDEX IF NOT EXISTS contacts_profession_idx ON public.contacts(profession);
CREATE INDEX IF NOT EXISTS contacts_associated_property_id_idx ON public.contacts(associated_property_id);

-- Contacts policies
DROP POLICY IF EXISTS "Users can view own contacts" ON public.contacts;
CREATE POLICY "Users can view own contacts" ON public.contacts
    FOR SELECT USING (auth.uid()::text = user_id);

DROP POLICY IF EXISTS "Users can insert own contacts" ON public.contacts;
CREATE POLICY "Users can insert own contacts" ON public.contacts
    FOR INSERT WITH CHECK (auth.uid()::text = user_id);

DROP POLICY IF EXISTS "Users can update own contacts" ON public.contacts;
CREATE POLICY "Users can update own contacts" ON public.contacts
    FOR UPDATE USING (auth.uid()::text = user_id);

DROP POLICY IF EXISTS "Users can delete own contacts" ON public.contacts;
CREATE POLICY "Users can delete own contacts" ON public.contacts
    FOR DELETE USING (auth.uid()::text = user_id);

-- Enable realtime
alter publication supabase_realtime add table contacts;
