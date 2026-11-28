// ==========================================
// LEXORA - SUPABASE DATABASE CONFIGURATION
// ==========================================

import { createClient } from
'https://esm.sh/@supabase/supabase-js@2';

// Supabase Project URL
const SUPABASE_URL = 'https://zipdjdqhprtktkgdnqab.supabase.co';

// Supabase Publishable Key
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_dD6kiUcM4NgEAvYbZQIQvw_c2p0sLWR';

// Initialize Supabase
export const supabase = createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);

console.log('LEXORA: Supabase configuration loaded!');

// Test actual connection to Supabase
async function testSupabaseConnection() {
    const { data, error } = await supabase
        .from('site_content')
        .select('id')
        .limit(1);

    if (error) {
        console.error('LEXORA: Supabase connection failed:', error.message);
    } else {
        console.log('LEXORA: Supabase connection successful!');
    }
}

testSupabaseConnection();