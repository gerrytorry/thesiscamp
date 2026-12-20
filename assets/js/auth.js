import { config, demoMode } from './config.js';
let client;
export let recoverySession = false;
export async function getClient() {
  if (demoMode) {
    return null;
  }
  if (!config.supabaseUrl || !config.supabaseKey) {
    throw new Error('Supabase belum dikonfigurasi. Hubungi admin.');
  }
  if (!client) {
    const {
      createClient
    } = await import(config.sdkUrl);
    client = createClient(config.supabaseUrl, config.supabaseKey);
    client.auth.onAuthStateChange(event => {
      if (event === 'PASSWORD_RECOVERY') {
        recoverySession = true;
        window.dispatchEvent(new Event('thesiscamp-recovery'));
      }
    });
  }
  return client;
}
export async function currentUser() {
  if (demoMode) {
    return sessionStorage.getItem('thesiscamp-demo-user');
  }
  if (!config.supabaseUrl || !config.supabaseKey) {
    return null;
  }
  const db = await getClient();
  const {
    data,
    error
  } = await db.auth.getUser();
  if (error && error.name !== 'AuthSessionMissingError') {
    throw error;
  }
  return data.user?.id || null;
}
export async function login(email, password) {
  const db = await getClient();
  const {
    data,
    error
  } = await db.auth.signInWithPassword({
    email,
    password
  });
  if (error) {
    throw new Error('Login gagal. Periksa email, sandi, dan koneksi Anda.');
  }
  return data.user.id;
}
export async function logout() {
  if (demoMode) {
    sessionStorage.removeItem('thesiscamp-demo-user');
  } else {
    const {
      error
    } = await (await getClient()).auth.signOut();
    if (error) {
      throw error;
    }
  }
}
export async function resetPassword(email) {
  if (demoMode) {
    throw new Error('Pemulihan sandi hanya tersedia pada akun Supabase.');
  }
  const redirectTo = new URL('./index.html', location.href).href;
  const {
    error
  } = await (await getClient()).auth.resetPasswordForEmail(email, {
    redirectTo
  });
  if (error) {
    throw error;
  }
}
export async function updatePassword(password) {
  const {
    error
  } = await (await getClient()).auth.updateUser({
    password
  });
  if (error) {
    throw error;
  }
}
