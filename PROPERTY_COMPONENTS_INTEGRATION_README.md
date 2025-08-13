# Property Management Components Integration Guide

## Overview

This README outlines the necessary changes to integrate five property management components into the existing Real Estate Due Diligence Dashboard:

1. `new-property-form.tsx` - Form for creating/editing properties
2. `property-card.tsx` - Display component for individual properties
3. `property-image-editor.tsx` - Advanced image editing for properties
4. `property-image-uploader.tsx` - Image upload and management
5. `property-selector.tsx` - Property selection interface

## Current Database Structure Analysis

Based on the existing `supabase/migrations/initial-setup.sql`, the current database has:
- `users` table with authentication and profile data
- `subscriptions` table for payment management
- `webhook_events` table for Stripe webhooks

**❗ CRITICAL MISSING TABLES**: The components expect `properties` and `images` tables that don't exist yet.

## Required Database Changes

### 1. Create Properties Table

```sql
-- Create properties table
CREATE TABLE IF NOT EXISTS public.properties (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id text NOT NULL REFERENCES public.users(user_id) ON DELETE CASCADE,
    title text NOT NULL,
    currency_type text NOT NULL DEFAULT 'USD' CHECK (currency_type IN ('USD', 'DOP')),
    listing_price numeric,
    acquisition_price numeric,
    plot_number text,
    property_type text NOT NULL DEFAULT 'House' CHECK (property_type IN (
        'Land', 'House', 'Apartment Building', 'Condo', 
        'Commercial', 'Industrial', 'Mixed-Use', 'Hotel/Resort'
    )),
    property_status text NOT NULL DEFAULT 'interested' CHECK (property_status IN (
        'interested', 'in_progress', 'owned', 'Stored'
    )),
    image_path text,
    image_data text, -- Base64 encoded image data
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Create indexes
CREATE INDEX IF NOT EXISTS properties_user_id_idx ON public.properties(user_id);
CREATE INDEX IF NOT EXISTS properties_status_idx ON public.properties(property_status);
CREATE INDEX IF NOT EXISTS properties_type_idx ON public.properties(property_type);

-- Enable RLS
ALTER TABLE public.properties ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Users can view own properties" ON public.properties
    FOR SELECT USING (auth.uid()::text = user_id);

CREATE POLICY "Users can insert own properties" ON public.properties
    FOR INSERT WITH CHECK (auth.uid()::text = user_id);

CREATE POLICY "Users can update own properties" ON public.properties
    FOR UPDATE USING (auth.uid()::text = user_id);

CREATE POLICY "Users can delete own properties" ON public.properties
    FOR DELETE USING (auth.uid()::text = user_id);

-- Enable realtime
alter publication supabase_realtime add table properties;
```

### 2. Create Images Table

```sql
-- Create images table
CREATE TABLE IF NOT EXISTS public.images (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id text NOT NULL REFERENCES public.users(user_id) ON DELETE CASCADE,
    property_id uuid REFERENCES public.properties(id) ON DELETE CASCADE,
    original_filename text NOT NULL,
    filename text NOT NULL,
    file_size integer NOT NULL,
    width integer NOT NULL,
    height integer NOT NULL,
    format text NOT NULL,
    image_data text NOT NULL, -- Base64 encoded image data
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Create indexes
CREATE INDEX IF NOT EXISTS images_user_id_idx ON public.images(user_id);
CREATE INDEX IF NOT EXISTS images_property_id_idx ON public.images(property_id);

-- Enable RLS
ALTER TABLE public.images ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Users can view own images" ON public.images
    FOR SELECT USING (auth.uid()::text = user_id);

CREATE POLICY "Users can insert own images" ON public.images
    FOR INSERT WITH CHECK (auth.uid()::text = user_id);

CREATE POLICY "Users can update own images" ON public.images
    FOR UPDATE USING (auth.uid()::text = user_id);

CREATE POLICY "Users can delete own images" ON public.images
    FOR DELETE USING (auth.uid()::text = user_id);

-- Enable realtime
alter publication supabase_realtime add table images;
```

## Required File Modifications

### 1. Update Supabase Types

The `src/types/supabase.ts` file needs to be regenerated to include the new tables. Run:

```bash
npx supabase gen types typescript --project-id YOUR_PROJECT_ID > src/types/supabase.ts
```

### 2. Move Components to Correct Location

The `new-property-form.tsx` file is currently in the root directory. It should be moved to:
```
src/components/new-property-form.tsx
```

### 3. Fix Import Paths

All components have incorrect import paths that need to be updated:

**Current (incorrect):**
```typescript
import { createClient } from "../../supabase/client";
```

**Should be:**
```typescript
import { createClient } from "../../supabase/client";
// OR for components in src/components/
import { createClient } from "../../supabase/client";
```

### 4. Add Missing UI Components

The components use UI components that may not exist. Ensure these are available:
- `Dialog`, `DialogContent`, `DialogHeader`, `DialogTitle` (✅ exists)
- `Label` (✅ exists)
- All other UI components are already present

### 5. Integration with Dashboard

Update `src/app/dashboard/page.tsx` to integrate the property components:

```typescript
// Add imports
import PropertySelector from "@/components/property-selector";
import NewPropertyForm from "@/components/new-property-form";

// Replace the static Properties tab content with:
<TabsContent value="properties" className="space-y-6">
  <PropertySelector 
    // Add props for property management
  />
</TabsContent>
```

## Required Dependencies

Ensure these dependencies are installed:

```bash
npm install react-image-crop
```

The `react-image-crop` package is used by the image editor components but may not be installed.

## Storage Configuration

### Option 1: Supabase Storage (Recommended)

Create a storage bucket for property images:

```sql
-- Create storage bucket
INSERT INTO storage.buckets (id, name, public) VALUES ('property-images', 'property-images', true);

-- Create storage policies
CREATE POLICY "Users can upload property images" ON storage.objects
    FOR INSERT WITH CHECK (bucket_id = 'property-images' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can view property images" ON storage.objects
    FOR SELECT USING (bucket_id = 'property-images');

CREATE POLICY "Users can delete own property images" ON storage.objects
    FOR DELETE USING (bucket_id = 'property-images' AND auth.uid()::text = (storage.foldername(name))[1]);
```

### Option 2: Base64 Storage (Current Implementation)

The components currently store images as base64 data in the database. This works but has limitations:
- Larger database size
- Slower queries
- No CDN benefits

## Authentication Integration

The components expect user authentication. Ensure:

1. **Server-side authentication** for dashboard pages:
```typescript
// In dashboard pages
import { createClient } from "../../../supabase/server";

const supabase = await createClient();
const { data: { user } } = await supabase.auth.getUser();
```

2. **Client-side authentication** for components:
```typescript
// In components
import { createClient } from "../../supabase/client";

const supabase = createClient();
const { data: { user } } = await supabase.auth.getUser();
```

## Questions and Considerations

### 🤔 **Questions for Implementation:**

1. **Image Storage Strategy**: 
   - Should we use Supabase Storage (recommended) or continue with base64 database storage?
   - What's the expected image size limit? supabase storage, size industry standards

2. **Property Status Workflow**:
   - Are the current status options (interested, in_progress, owned, Stored) sufficient? yes
   - Should there be automatic status transitions? yes when due diligence is started = in progress , when due diligence are all completed or waived = owned, user should keep control of statuses through the edit property fonction

3. **Currency Handling**:
   - Should we add currency conversion features? yes daily fx checkup and have a field in the db for it
   - Are DOP and USD the only required currencies? yes

4. **Property Types**:
   - Are the current property types comprehensive for Dominican Republic market? yes
   - Should we add location-specific fields (province, municipality)? no

5. **Due Diligence Integration**:
   - How should properties connect to the existing due diligence tracking in the dashboard? yes
   - Should property creation automatically create due diligence checklists? yes the due diligence Checklist is on a per property basis and should be associated with property id

6. **Image Management**:
   - Should there be image compression/optimization? compress it for faster loading when save in image uploader component
   - Multiple images per property or single main image? single main image and compress it for faster loading

7. **Data Migration**:
   - Are there existing properties to migrate? no
   - Should we create sample data for testing? no

8. **Performance Considerations**:
   - Expected number of properties per user? depending on subribsion tier free = 1, sarter 9 = 3, pro 49 = 19, magnate 199 = 999
   - Should we implement pagination for property lists? filtered by status first displayed status 'in_progress', 'interested', 'owned', 'Stored' there shoul be 4 cards with number of properties for each status, displayed 1 status at a time default is in progress.

### ⚠️ **Potential Issues:**

1. **Large Base64 Images**: Storing images as base64 in the database can cause performance issues
2. **Missing Error Boundaries**: Components don't have comprehensive error handling
3. **No Offline Support**: Components require constant internet connection
4. **Image Processing**: Heavy image processing happens on the client side

### 🔧 **Recommended Improvements:**

1. **Add Loading States**: Better UX during data operations
2. **Implement Caching**: For property lists and images
3. **Add Bulk Operations**: For managing multiple properties
4. **Responsive Design**: Ensure mobile compatibility
5. **Accessibility**: Add proper ARIA labels and keyboard navigation

## Implementation Priority

### Phase 1 (Critical - Required for Basic Functionality)
1. Create database tables and migrations
2. Move and fix component file locations
3. Update import paths
4. Install missing dependencies
5. Update Supabase types

### Phase 2 (Important - Enhanced Functionality)
1. Integrate with dashboard
2. Set up storage bucket
3. Add proper error handling
4. Implement loading states

### Phase 3 (Nice to Have - Optimization)
1. Add image optimization
2. Implement caching
3. Add bulk operations
4. Enhance mobile experience

## Testing Checklist

After implementation, test:
- [ ] Property creation and editing
- [ ] Image upload and display
- [ ] Property selection and filtering
- [ ] User authentication and data isolation
- [ ] Mobile responsiveness
- [ ] Error handling scenarios
- [ ] Database constraints and validations

---

**Next Steps**: 
1. Create the database migration file with the required tables
2. Move components to correct locations
3. Fix import paths and dependencies
4. Test basic functionality
5. Address the questions above based on business requirements
