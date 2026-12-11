import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    console.error('❌ Missing Supabase environment variables in /api/payment/route.ts');
}

// Create a Supabase client with the Service Role key (bypasses RLS for secure operations)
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
            referenceCode,
            method,
            amountPaid,
            currency,
            paymentDate,
            exchangeRateUsed,
            receiptUrl
        } = body;

        // ==========================================
        // 1. BASIC VALIDATION
        // ==========================================
        if (!userId || !referenceCode || !method || !amountPaid || !currency || !paymentDate || !receiptUrl) {
            return NextResponse.json(
                { success: false, error: 'Faltan datos requeridos para procesar el pago.' },
                { status: 400 }
            );
        }

        if (referenceCode.trim().length < 4) {
            return NextResponse.json(
                { success: false, error: 'El código de confirmación debe tener al menos 4 caracteres.' },
                { status: 400 }
            );
        }

        // Ensure the payment date is not in the future
        const today = new Date().toISOString().split('T')[0];
        if (paymentDate > today) {
            return NextResponse.json(
                { success: false, error: 'La fecha de pago no puede estar en el futuro.' },
                { status: 400 }
            );
        }

        const supabase = getAdminClient();

        // ==========================================
        // 2. CHECK FOR DUPLICATE CONFIRMATION CODE
        // ==========================================
        // We check if ANY user in the system has already used this reference code
        const { data: existingPayment, error: checkError } = await supabase
            .from('payment_status')
            .select('id, payment_state')
            .eq('reference_code', referenceCode.trim())
            .maybeSingle();

        if (checkError) {
            throw new Error(`Database error while checking code: ${checkError.message}`);
        }

        if (existingPayment) {
            // If the code exists and is already pending or approved, reject it.
            if (existingPayment.payment_state === 'pending_review' || existingPayment.payment_state === 'approved') {
                return NextResponse.json(
                    { success: false, error: 'Este código de confirmación ya ha sido registrado. Si crees que es un error, contacta a soporte.' },
                    { status: 409 } // Conflict
                );
            }

            // If the code exists but was rejected, we can allow them to try again (optional logic)
            // If you want to block rejected codes too, change this to return 409.
        }

        // ==========================================
        // 3. VERIFY USER EXISTS
        // ==========================================
        const { data: userExists, error: userError } = await supabase
            .from('users_info')
            .select('id')
            .eq('id', userId)
            .maybeSingle();

        if (userError || !userExists) {
            return NextResponse.json(
                { success: false, error: 'Usuario no encontrado en el sistema.' },
                { status: 404 }
            );
        }

        // ==========================================
        // 4. SAVE PAYMENT DETAILS TO DATABASE
        // ==========================================
        const { error: updateError } = await supabase
            .from('payment_status')
            .upsert({
                id: userId,
                payment_state: 'pending_review',
                payment_method: method,
                reference_code: referenceCode.trim(),
                amount_paid: amountPaid,
                currency_paid: currency,
                payment_date: paymentDate,
                exchange_rate_used: exchangeRateUsed || null,
                receipt_url: receiptUrl,
                user_submitted_at: new Date().toISOString(),
                // Reset confirmation fields if they are retrying after a rejection
                confirmed_at: null,
                confirmed_by: null,
            });

        if (updateError) {
            console.error('[Payment API] Supabase Update Error:', updateError);
            throw new Error(updateError.message);
        }

        // ==========================================
        // 5. LOG ACTIVITY (Optional but recommended)
        // ==========================================
        await supabase.from('activity_logs').insert({
            user_id: userId,
            event_type: 'payment_submitted',
            description: `Comprobante de pago enviado vía ${method === 'pago_movil' ? 'Pago Móvil' : 'Zelle'}. Código: ${referenceCode}`,
            metadata: { amount: amountPaid, currency, paymentDate }
        });

        // ==========================================
        // 6. RETURN SUCCESS
        // ==========================================
        return NextResponse.json({
            success: true,
            message: 'Comprobante de pago recibido y en espera de revisión.',
        });

    } catch (err: any) {
        console.error('[Payment API] Exception:', err);
        return NextResponse.json(
            { success: false, error: err?.message || 'Error interno del servidor al procesar el pago.' },
            { status: 500 }
        );
    }
}