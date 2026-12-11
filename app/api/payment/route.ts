import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

function getAdminClient() {
    return createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
        auth: { persistSession: false },
    });
}

export async function POST(req: Request) {
    try {
        const body = await req.json();
        const {
            userId,
            userEmail, // We need this from the frontend!
            referenceCode,
            method,
            amountPaid,
            currency,
            paymentDate,
            exchangeRateUsed,
            fullName // Pass this from frontend too
        } = body;

        // 1. BASIC VALIDATION
        if (!userId || !referenceCode || !method || !amountPaid || !currency || !paymentDate) {
            return NextResponse.json(
                { success: false, error: 'Faltan datos requeridos para procesar el pago.' },
                { status: 400 }
            );
        }

        const supabase = getAdminClient();

        // ==========================================
        // 2. ENSURE USER EXISTS IN users_info
        // ==========================================
        // Check if user exists in users_info
        const { data: existingUser } = await supabase
            .from('users_info')
            .select('id')
            .eq('id', userId)
            .maybeSingle();

        let finalUserId = userId;

        // If they don't exist, create a minimal profile (using email as fallback)
        if (!existingUser) {
            console.log(`[Payment API] Creating missing users_info record for ID: ${userId}`);
            const nameParts = (fullName || 'Usuario Pendiente').split(' ');

            const { error: insertUserError } = await supabase.from('users_info').insert({
                id: userId,
                first_name: nameParts[0] || 'Usuario',
                last_name: nameParts.slice(1).join(' ') || 'Registrado',
                id_number: `TEMP-${Date.now()}`, // Temp value to satisfy NOT NULL UNIQUE
                role: 'user',
                ID_Type: true
            });

            if (insertUserError) {
                throw new Error(`No se pudo crear el usuario en users_info: ${insertUserError.message}`);
            }

            // Also create contact_info if missing
            if (userEmail) {
                await supabase.from('contact_info').insert({
                    id: userId,
                    email: userEmail.toLowerCase().trim(),
                    phone: null
                });
            }
        }

        // ==========================================
        // 3. CHECK FOR DUPLICATE CONFIRMATION CODE
        // ==========================================
        const { data: existingPayment } = await supabase
            .from('payment_status')
            .select('id, payment_state')
            .eq('reference_code', referenceCode.trim())
            .maybeSingle();

        if (existingPayment && (existingPayment.payment_state === 'pending_review' || existingPayment.payment_state === 'approved')) {
            return NextResponse.json(
                { success: false, error: 'Este código de confirmación ya ha sido registrado.' },
                { status: 409 }
            );
        }

        // ==========================================
        // 4. SAVE PAYMENT DETAILS
        // ==========================================
        const { error: updateError } = await supabase
            .from('payment_status')
            .upsert({
                id: finalUserId,
                payment_state: 'pending_review',
                payment_method: method,
                reference_code: referenceCode.trim(),
                amount_paid: amountPaid,
                currency_paid: currency,
                payment_date: paymentDate,
                exchange_rate_used: exchangeRateUsed || null,
                user_submitted_at: new Date().toISOString(),
            });

        if (updateError) throw new Error(updateError.message);

        // ==========================================
        // 5. LOG ACTIVITY
        // ==========================================
        await supabase.from('activity_logs').insert({
            user_id: finalUserId,
            event_type: 'payment_submitted',
            description: `Comprobante de pago enviado vía ${method === 'pago_movil' ? 'Pago Móvil' : 'Zelle'}.`,
            metadata: { amount: amountPaid, currency, paymentDate }
        });

        return NextResponse.json({
            success: true,
            message: 'Comprobante de pago recibido y en espera de revisión.',
        });

    } catch (err: any) {
        console.error('[Payment API] Exception:', err);
        return NextResponse.json(
            { success: false, error: err?.message || 'Error interno del servidor.' },
            { status: 500 }
        );
    }
}