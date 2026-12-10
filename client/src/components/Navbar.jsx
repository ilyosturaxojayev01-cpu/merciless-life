import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useApp } from '../ctx.js';
import { useClock, fmtTime } from '../time.js';

export default function Navbar() {
  const { user, consent, logout } = useApp();
  const now = useClock();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <header className="nav">
      <Link to="/" className="brand" onClick={close}><span className="dot" />AI Interview</Link>
      <nav className={'nav-links' + (open ? ' open' : '')} onClick={close}>
        {user ? (<>
          <NavLink to="/fields">Intervyu</NavLink>
          <NavLink to="/history">Suhbatlar tarixi</NavLink>
          <button className="out-menu" onClick={() => { logout(); nav('/'); }}>Chiqish</button>
        </>) : (<>
          <Link to="/#about">Sayt haqida</Link>
          <Link to="/#security">Xavfsizlik</Link>
          {consent && <Link to="/register" className="reg-menu">Ro'yxatdan o'tish</Link>}
        </>)}
      </nav>
      <button className="burger" aria-label="Menyu" aria-expanded={open} onClick={() => setOpen(o => !o)}><span /><span /><span /></button>
      <div className="nav-right">
        <span className="clock" title="Toshkent vaqti">UTC+5 · {fmtTime(now)}</span>
        {user ? (<>
          <NavLink to="/fields" className="btn primary quick">Intervyu</NavLink>
          <span className="who">{user.name}</span>
          <button className="btn ghost out-top" onClick={() => { logout(); nav('/'); }}>Chiqish</button>
        </>) : (<>
          <Link to="/login" className="btn ghost">Kirish</Link>
          {consent && <Link to="/register" className="btn primary pop reg-top">Ro'yxatdan o'tish</Link>}
        </>)}
      </div>
    </header>
  );
}
