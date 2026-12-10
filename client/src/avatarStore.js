// Har bir kasb uchun foydalanuvchi qo'ygan rasm serverda (MongoDB) akkauntga bog'lab saqlanadi.
// Brauzerda faqat vaqtinchalik ko'rsatish uchun (blob URL) ushlab turiladi, shuning uchun boshqa qurilmadan kirsangiz ham rasmlar chiqadi.
import { useSyncExternalStore } from 'react';
import { api } from './api.js';

let map = {};        // { fieldId: blobUrl }
let gen = 0;         // chiqib/kirib turganda eski so'rov natijasi aralashib qolmasligi uchun
const subs = new Set();
const set = (next) => { map = next; subs.forEach((f) => f()); };
const subscribe = (f) => { subs.add(f); return () => subs.delete(f); };

export const useAvatars = () => useSyncExternalStore(subscribe, () => map);
export const useAvatarUrl = (fieldId) => useAvatars()[fieldId] || '';

// Kirgandan keyin: serverdan shu foydalanuvchining barcha rasmlarini olib keladi
export async function loadAvatars() {
  const my = ++gen;
  let list;
  try { list = await api.get('/avatars'); } catch { return; }
  const entries = await Promise.all(list.map(async (a) => {
    try { return [a.fieldId, URL.createObjectURL(await api.blob(`/avatars/${a.fieldId}`))]; } catch { return null; }
  }));
  const ok = entries.filter(Boolean);
  if (my !== gen) { ok.forEach(([, u]) => URL.revokeObjectURL(u)); return; }
  Object.values(map).forEach((u) => URL.revokeObjectURL(u));
  set(Object.fromEntries(ok));
}

// Chiqib ketganda: boshqa foydalanuvchi rasmlari ko'rinib qolmasligi uchun tozalaydi
export function clearAvatars() {
  gen++;
  Object.values(map).forEach((u) => URL.revokeObjectURL(u));
  set({});
}

export async function saveAvatar(fieldId, blob) {
  await api.putFile(`/avatars/${fieldId}`, blob);
  if (map[fieldId]) URL.revokeObjectURL(map[fieldId]);
  set({ ...map, [fieldId]: URL.createObjectURL(blob) });
}

export async function removeAvatar(fieldId) {
  await api.del(`/avatars/${fieldId}`);
  if (map[fieldId]) URL.revokeObjectURL(map[fieldId]);
  const { [fieldId]: _, ...rest } = map;
  set(rest);
}

// Tanlangan rasmni kichraytirib (eng uzun tomoni 1000px) JPEG qiladi: baza yengil bo'ladi, yuklash tez bo'ladi
export async function compressImage(file, max = 1000, quality = 0.86) {
  if (!file || !/^image\//.test(file.type)) throw new Error('Faqat rasm faylini tanlang');
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((ok, no) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = () => no(new Error("Rasmni o'qib bo'lmadi. JPG, PNG yoki WEBP tanlang"));
      i.src = url;
    });
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(1, Math.round(img.naturalWidth * k)), h = Math.max(1, Math.round(img.naturalHeight * k));
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
    g.drawImage(img, 0, 0, w, h);
    return await new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("Rasmni qayta ishlab bo'lmadi"))), 'image/jpeg', quality));
  } finally { URL.revokeObjectURL(url); }
}
