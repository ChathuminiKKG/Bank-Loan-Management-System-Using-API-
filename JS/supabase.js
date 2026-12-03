
const SUPABASE_URL = "https://umrbbqkninrbcptdozjq.supabase.co";

const SUPABASE_KEY = "sb_publishable_wo2WhcnCYKzIX9KyxvIGoA_aAYNdC5y";

const { createClient } = supabase;

const supabaseClient = createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);
