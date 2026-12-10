import express, { Router } from 'express';
import { requireAuth } from '../middleware.js';
import { Avatar } from '../models.js';
import { FIELDS } from '../fields.js';

// Kasb rasmlari foydalanuvchi akkauntiga bog'lanadi va MongoDB'da saqlanadi,
// shuning uchun qaysi qurilma/brauzerdan kirmasin, rasmlar o'sha-o'sha turadi.
const r = Router();
const MAX_BYTES = 3 * 1024 * 1024;
const META = 'fieldId contentType size updatedAt';

function sniff(b) {
  if (b.length < 12) return null;
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP') return 'image/webp';
  return null;
}
const knownField = (id) => FIELDS.some((f) => f.id === id);

// Foydalanuvchining barcha rasmlari ro'yxati (rasm baytlarisiz)
r.get('/avatars', requireAuth, async (req, res) => {
  try {
    res.set('Cache-Control', 'private, no-store');
    res.json(await Avatar.find({ user: req.userId }).select(META).lean());
  } catch (e) { console.error(e); res.status(500).json({ error: 'Server xatosi' }); }
});

// Bitta kasb rasmi (rasmning o'zi)
r.get('/avatars/:fieldId', requireAuth, async (req, res) => {
  try {
    const a = await Avatar.findOne({ user: req.userId, fieldId: req.params.fieldId });
    if (!a) return res.status(404).json({ error: 'Rasm topilmadi' });
    res.set({ 'Content-Type': a.contentType, 'Cache-Control': 'private, no-cache', 'X-Content-Type-Options': 'nosniff' });
    res.send(a.data);
  } catch (e) { console.error(e); res.status(500).json({ error: 'Server xatosi' }); }
});

// Rasmni saqlash/almashtirish (tanasi: xom rasm baytlari)
r.put('/avatars/:fieldId', requireAuth, express.raw({ type: () => true, limit: MAX_BYTES }), async (req, res) => {
  try {
    if (!knownField(req.params.fieldId)) return res.status(400).json({ error: "Yo'nalish topilmadi" });
    const buf = req.body;
    if (!Buffer.isBuffer(buf) || !buf.length) return res.status(400).json({ error: 'Rasm yuborilmadi' });
    const type = sniff(buf);
    if (!type) return res.status(400).json({ error: 'Faqat JPG, PNG yoki WEBP rasm yuklash mumkin' });
    const doc = await Avatar.findOneAndUpdate(
      { user: req.userId, fieldId: req.params.fieldId },
      { contentType: type, data: buf, size: buf.length },
      { upsert: true, new: true, setDefaultsOnInsert: true, projection: META },
    ).lean();
    res.json(doc);
  } catch (e) { console.error(e); res.status(500).json({ error: "Rasmni saqlab bo'lmadi" }); }
});

r.delete('/avatars/:fieldId', requireAuth, async (req, res) => {
  try {
    await Avatar.deleteOne({ user: req.userId, fieldId: req.params.fieldId });
    res.json({ ok: true });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Server xatosi' }); }
});

export default r;
