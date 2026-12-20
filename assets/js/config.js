// Hanya URL proyek dan publishable/anon key. Jangan isi secret/service-role key.
export const config = Object.freeze({
  supabaseUrl: 'https://fudrkdyjbmpzuovaomfb.supabase.co',
  supabaseKey: 'sb_publishable_zr_ojxJuGeqUiOrNw8yoJA_rRHzeXOt',
  sdkUrl: 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/+esm'
});
export const isLocal = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
export const demoMode = isLocal && new URLSearchParams(location.search).get('demo') === '1';
