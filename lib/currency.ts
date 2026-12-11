import { supabase } from './supabase';

export interface CurrencyRate {
    code: string;
    rate: number;
    load_date: string;
}

/**
 * Fetches the daily exchange rate (USD to VES) from our backend route.
 * The backend ensures it only hits the external API once per day.
 */
export async function getDailyExchangeRate(): Promise<{ success: boolean; rate?: number; error?: string }> {
    try {
        const res = await fetch('/api/currency', { cache: 'no-store' });
        const json = await res.json();

        if (!res.ok || !json.success) {
            return { success: false, error: json.error || 'Error fetching exchange rate' };
        }

        return { success: true, rate: json.rate };
    } catch (err: any) {
        return { success: false, error: err.message };
    }
}