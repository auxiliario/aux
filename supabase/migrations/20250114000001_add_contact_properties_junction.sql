-- Create junction table for many-to-many relationship between contacts and properties
CREATE TABLE IF NOT EXISTS public.contact_properties (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    contact_id uuid NOT NULL REFERENCES public.contacts(id) ON DELETE CASCADE,
    property_id uuid NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(contact_id, property_id)
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS contact_properties_contact_id_idx ON public.contact_properties(contact_id);
CREATE INDEX IF NOT EXISTS contact_properties_property_id_idx ON public.contact_properties(property_id);

-- Migrate existing data from contacts.associated_property_id to junction table
INSERT INTO public.contact_properties (contact_id, property_id)
SELECT id, associated_property_id
FROM public.contacts
WHERE associated_property_id IS NOT NULL;

-- Add policies for contact_properties table
DROP POLICY IF EXISTS "Users can view own contact properties" ON public.contact_properties;
CREATE POLICY "Users can view own contact properties" ON public.contact_properties
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.contacts c 
            WHERE c.id = contact_properties.contact_id 
            AND c.user_id = auth.uid()::text
        )
    );

DROP POLICY IF EXISTS "Users can insert own contact properties" ON public.contact_properties;
CREATE POLICY "Users can insert own contact properties" ON public.contact_properties
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.contacts c 
            WHERE c.id = contact_properties.contact_id 
            AND c.user_id = auth.uid()::text
        )
    );

DROP POLICY IF EXISTS "Users can update own contact properties" ON public.contact_properties;
CREATE POLICY "Users can update own contact properties" ON public.contact_properties
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM public.contacts c 
            WHERE c.id = contact_properties.contact_id 
            AND c.user_id = auth.uid()::text
        )
    );

DROP POLICY IF EXISTS "Users can delete own contact properties" ON public.contact_properties;
CREATE POLICY "Users can delete own contact properties" ON public.contact_properties
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM public.contacts c 
            WHERE c.id = contact_properties.contact_id 
            AND c.user_id = auth.uid()::text
        )
    );

-- Enable realtime for the junction table
alter publication supabase_realtime add table contact_properties;

-- Keep the associated_property_id column for backward compatibility but make it nullable
-- We'll remove it in a future migration once all code is updated
ALTER TABLE public.contacts ALTER COLUMN associated_property_id DROP NOT NULL;
