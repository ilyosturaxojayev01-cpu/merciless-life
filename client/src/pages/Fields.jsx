import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { LANGS } from '../data.js';
import { useAvatars, saveAvatar, removeAvatar, compressImage } from '../avatarStore.js';

export default function Fields() {
  const nav = useNavigate();
  const [fields, setFields] = useState([]);
  const [sel, setSel] = useState(null);
  const [lang, setLang] = useState('uz');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const avatars = useAvatars();
  const [pending, setPending] = useState(null); // tanlangan, hali saqlanmagan rasm: { blob, url }
  const [imgOpen, setImgOpen] = useState(false);
  const [imgBusy, setImgBusy] = useState(false);
  const [imgErr, setImgErr] = useState('');
  const [imgMsg, setImgMsg] = useState('');
  useEffect(() => { api.get('/fields').then(setFields).catch((e) => setErr(e.message)); }, []);

  const dropPending = () => setPending((p) => { if (p) URL.revokeObjectURL(p.url); return null; });
  useEffect(() => { dropPending(); setImgErr(''); setImgMsg(''); }, [sel]);
  const closeImg = () => { dropPending(); setImgErr(''); setImgMsg(''); setImgOpen(false); };
  const pick = async (e) => {
    const f = e.target.files?.[0]; e.target.value = '';
    if (!f) return;
    setImgErr(''); setImgMsg('');
    try { const blob = await compressImage(f); dropPending(); setPending({ blob, url: URL.createObjectURL(blob) }); }
    catch (x) { setImgErr(x.message); }
  };
  const saveImg = async () => {
    if (!pending) return;
    setImgBusy(true); setImgErr(''); setImgMsg('');
    try { await saveAvatar(sel.id, pending.blob); dropPending(); setImgMsg('Rasm akkauntingizga saqlandi ✓'); }
    catch (x) { setImgErr(x.message); }
    finally { setImgBusy(false); }
  };
  const delImg = async () => {
    setImgBusy(true); setImgErr(''); setImgMsg('');
    try { dropPending(); await removeAvatar(sel.id); setImgMsg("Rasm o'chirildi"); }
    catch (x) { setImgErr(x.message); }
    finally { setImgBusy(false); }
  };
  const shown = pending?.url || (sel && avatars[sel.id]) || '';

  const start = async () => {
    setErr(''); setBusy(true);
    try { nav('/interview', { state: { session: await api.post('/interviews/start', { fieldId: sel.id, language: lang }) } }); }
    catch (e) { setErr(e.message); setBusy(false); }
  };
  return (
    <div className="page">
      <h1 className="page-title">Qaysi soha bo'yicha suhbatlashamiz?</h1>
      <p className="muted">Yo'nalishni tanlang. AI intervyuer shu sohaga xos kiyimda chiqadi va aynan shu soha uchun savollar beradi.</p>
      <div className="grid">
        {fields.map((f) => (
          <button key={f.id} className={`field ${sel?.id === f.id ? 'on' : ''}`} style={{ '--ac': f.accent }} onClick={() => setSel(f)}>
            <span className="ficon">{f.icon}</span>
            <span className="ftitle">{f.title}</span>
            <span className="forg">{f.org}{avatars[f.id] ? ' · 🖼' : ''}</span>
          </button>
        ))}
      </div>
      {sel && imgOpen && (
        <div className="imgmodal" onClick={closeImg}>
        <div className="imgbox" onClick={(e) => e.stopPropagation()}>
          <div className="imgprev">
            {shown ? <img src={shown} alt="" /> : <span>{sel.icon}</span>}
          </div>
          <div className="imgform">
            <b>«{sel.title}» intervyuerining rasmi <button className="imgx" onClick={closeImg} aria-label="Yopish">✕</button></b>
            <small className="muted">Rasmni telefon yoki kompyuteringizdan tanlang (JPG, PNG, WEBP). U akkauntingizga saqlanadi va istalgan qurilmadan kirsangiz ham shu yerda turadi.</small>
            <div className="row">
              <label className="btn">Rasm tanlash<input type="file" accept="image/*" hidden onChange={pick} disabled={imgBusy} /></label>
              <button className="btn primary" disabled={!pending || imgBusy} onClick={saveImg}>{imgBusy ? 'Saqlanmoqda…' : 'Saqlash'}</button>
              <button className="btn" disabled={!avatars[sel.id] || imgBusy} onClick={delImg}>O'chirish</button>
            </div>
            {imgErr && <span className="error">{imgErr}</span>}
            {imgMsg && <small className="muted">{imgMsg}</small>}
          </div>
        </div>
        </div>
      )}
      <div className="startbar">
        <div className="langs">{LANGS.map((l) => <button key={l.id} className={`chip ${lang === l.id ? 'on' : ''}`} onClick={() => setLang(l.id)}>{l.label}</button>)}</div>
        <button className="btn" disabled={!sel} onClick={() => setImgOpen(true)}>🖼 Rasm qo'yish</button>
        <span className="muted">{sel ? sel.title : 'Yo\'nalish tanlanmagan'}</span>
        {err && <span className="error">{err}</span>}
        <button className="btn primary" disabled={!sel || busy} onClick={start}>{busy ? 'Ulanmoqda…' : 'Suhbatni boshlash'}</button>
      </div>
    </div>
  );
}
