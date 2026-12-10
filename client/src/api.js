export const getToken = () => localStorage.getItem('token');
const BASE = 'https://merciless-life-4.onrender.com/api';
const authHeader = () => (getToken() ? { Authorization: 'Bearer ' + getToken() } : {});

async function fail(res) {
  const data = await res.json().catch(() => ({}));
  throw new Error(data.error || 'Xatolik yuz berdi');
}

async function req(path, { method = 'GET', body } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...authHeader() },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Xatolik yuz berdi');
  return data;
}
export const api = {
  get: (p) => req(p),
  post: (p, b) => req(p, { method: 'POST', body: b }),
  patch: (p, b) => req(p, { method: 'PATCH', body: b }),
  del: (p) => req(p, { method: 'DELETE' }),
  // Rasm (binar) yuklab olish va yuborish
  blob: async (p) => {
    const res = await fetch(BASE + p, { headers: authHeader() });
    if (!res.ok) await fail(res);
    return res.blob();
  },
  putFile: async (p, blob) => {
    const res = await fetch(BASE + p, { method: 'PUT', headers: { 'Content-Type': blob.type || 'application/octet-stream', ...authHeader() }, body: blob });
    if (!res.ok) await fail(res);
    return res.json();
  },
};
