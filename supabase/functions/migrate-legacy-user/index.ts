import { createClient } from 'npm:@supabase/supabase-js@2';

type Payload = {
  email?: string;
  password?: string;
};

Deno.serve(async (req) => {
  try {
    if (req.method !== 'POST') {
      return new Response(JSON.stringify({ ok: false, error: 'Method not allowed' }), {
        status: 405,
        headers: { 'content-type': 'application/json' }
      });
    }

    const { email, password } = (await req.json()) as Payload;
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const rawPassword = String(password || '');

    if (!normalizedEmail || !rawPassword) {
      return new Response(JSON.stringify({ ok: false, error: 'Missing email or password' }), {
        status: 400,
        headers: { 'content-type': 'application/json' }
      });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!supabaseUrl || !serviceRoleKey) {
      return new Response(JSON.stringify({ ok: false, error: 'Server not configured' }), {
        status: 500,
        headers: { 'content-type': 'application/json' }
      });
    }

    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false }
    });

    // 1) Check legacy profile row and validate password (legacy system stored plaintext in password_hash)
    const { data: legacyUser, error: legacyError } = await admin
      .from('users')
      .select('*')
      .eq('email', normalizedEmail)
      .maybeSingle();

    if (legacyError) {
      return new Response(JSON.stringify({ ok: false, error: legacyError.message }), {
        status: 400,
        headers: { 'content-type': 'application/json' }
      });
    }

    if (!legacyUser) {
      return new Response(JSON.stringify({ ok: false, error: 'User not found' }), {
        status: 404,
        headers: { 'content-type': 'application/json' }
      });
    }

    if (String(legacyUser.password_hash || '') !== rawPassword) {
      return new Response(JSON.stringify({ ok: false, error: 'Invalid credentials' }), {
        status: 401,
        headers: { 'content-type': 'application/json' }
      });
    }

    const legacyId = String(legacyUser.id);

    // 2) Create Supabase Auth user (or fetch if already exists)
    const { data: created, error: createError } = await admin.auth.admin.createUser({
      email: normalizedEmail,
      password: rawPassword,
      email_confirm: true
    });

    if (createError) {
      // If user already exists in auth, just return ok; client will retry login.
      if (/already\s*registered|already\s*exists/i.test(createError.message)) {
        return new Response(JSON.stringify({ ok: true, note: 'Auth user already exists' }), {
          status: 200,
          headers: { 'content-type': 'application/json' }
        });
      }

      return new Response(JSON.stringify({ ok: false, error: createError.message }), {
        status: 400,
        headers: { 'content-type': 'application/json' }
      });
    }

    const newAuthId = created.user?.id;
    if (!newAuthId) {
      return new Response(JSON.stringify({ ok: false, error: 'Failed to create auth user' }), {
        status: 500,
        headers: { 'content-type': 'application/json' }
      });
    }

    // 3) Migrate profile + ownership. Prefer updating users.id so existing data keeps working.
    // FK constraints must be ON UPDATE CASCADE (migration 009).

    // Update domain tables explicitly too (safety if FK is missing)
    const tables = [
      { name: 'customers', col: 'user_id' },
      { name: 'items', col: 'user_id' },
      { name: 'udhaar_transactions', col: 'user_id' },
      { name: 'payment_transactions', col: 'user_id' },
      { name: 'bill_items', col: 'user_id' }
    ];

    for (const t of tables) {
      const { error: updErr } = await admin.from(t.name).update({ [t.col]: newAuthId }).eq(t.col, legacyId);
      if (updErr) {
        return new Response(JSON.stringify({ ok: false, error: updErr.message, stage: `update_${t.name}` }), {
          status: 400,
          headers: { 'content-type': 'application/json' }
        });
      }
    }

    // Finally update the profile primary key
    const { error: profileUpdateError } = await admin.from('users').update({ id: newAuthId }).eq('id', legacyId);
    if (profileUpdateError) {
      return new Response(JSON.stringify({ ok: false, error: profileUpdateError.message, stage: 'update_users_id' }), {
        status: 400,
        headers: { 'content-type': 'application/json' }
      });
    }

    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { 'content-type': 'application/json' }
    });
  } catch (e) {
    return new Response(JSON.stringify({ ok: false, error: (e as Error).message }), {
      status: 500,
      headers: { 'content-type': 'application/json' }
    });
  }
});
