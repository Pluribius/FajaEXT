import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

function getAdminClient() {
    return createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
}

export async function GET() {
    try {
        const supabase = getAdminClient();
        const today = new Date().toISOString().split('T')[0];

        // 1. Check if we already have today's rate
        const { data: existingRate } = await supabase
            .from('currency_rates')
            .select('rate')
            .eq('code', 'USD')
            .gte('load_date', `${today}T00:00:00Z`)
            .maybeSingle();

        if (existingRate) {
            console.log('[Currency API] Found today\'s rate in DB:', existingRate.rate);
            return NextResponse.json({ success: true, rate: existingRate.rate });
        }

        // 2. Fetch from DolarApi.com
        console.log('[Currency API] Fetching from DolarApi.com...');
        const apiRes = await fetch('https://ve.dolarapi.com/v1/dolares/oficial/ultimo', {
            method: 'GET',
            headers: {
                'Accept': 'application/json',
                'User-Agent': 'Mozilla/5.0' // Fallback Some APIs block default Node user agents
            },
            cache: 'no-store'
        });

        // DEBUG: Log the status code
        console.log('[Currency API] DolarApi Response Status:', apiRes.status);

        if (!apiRes.ok) {
            const errorText = await apiRes.text();
            console.error('[Currency API] DolarApi Error Body:', errorText);
            throw new Error(`DolarApi.com returned status ${apiRes.status}: ${errorText}`);
        }

        const apiData = await apiRes.json();

        // DEBUG: Log the entire response
        console.log('[Currency API] DolarApi Data:', JSON.stringify(apiData, null, 2));

        const newRate = apiData.venta || apiData.promedio;

        if (!newRate) {
            throw new Error(`Rate field is missing. Received: ${JSON.stringify(apiData)}`);
        }

        console.log('[Currency API] Saving new rate to DB:', newRate);

        // 3. Save the new rate to Supabase
        const { error: dbError } = await supabase.from('currency_rates').upsert(
            {
                code: 'USD',
                rate: newRate,
                load_date: new Date().toISOString()
            },
            { onConflict: 'code' }
        );

        if (dbError) {
            console.error('[Currency API] Database Save Error:', dbError);
        }

        return NextResponse.json({ success: true, rate: newRate });

    } catch (err: any) {
        console.error('[Currency API] CRITICAL ERROR:', err.message);

        // Fallback
        try {
            const supabase = getAdminClient();
            const { data: fallback } = await supabase
                .from('currency_rates')
                .select('rate')
                .eq('code', 'USD')
                .order('load_date', { ascending: false })
                .limit(1)
                .maybeSingle();

            if (fallback) {
                console.log('[Currency API] Using fallback rate:', fallback.rate);
                return NextResponse.json({ success: true, rate: fallback.rate, note: 'Using fallback rate' });
            }
        } catch (fallbackErr) {
            console.error('[Currency API] Fallback query failed:', fallbackErr);
        }

        return NextResponse.json({ success: false, error: err.message || 'No rates available' }, { status: 500 });
    }
}