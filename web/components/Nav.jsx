'use client';
import { useEffect, useRef, useState } from 'react';
import { useStore, store } from '../lib/store';
import { MENUS, DESIGN, menusWithCategories } from '../lib/menus';
import { fetchCategories } from '../lib/api';
import { sampleNavContrast } from '../lib/navContrast';
import AccountNav from './AccountNav';
import { BagIcon } from './NavIcons';

const canHover = () => matchMedia('(hover: hover) and (min-width: 1241px)').matches;

function Chevron() {
  return (
    <svg className="mchev" viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
      <path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function Nav({ variant = 'home', current }) {
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(null);
  const [onDark, setOnDark] = useState(false);
  // 'top': page not scrolled, clear bar. 'in': scrolled but still over the hero photo.
  const [overHero, setOverHero] = useState('');
  const [menus, setMenus] = useState(MENUS);
  const ref = useRef(null);
  const { designs } = useStore();
  const lab = variant === 'lab';

  const close = () => { setOpen(false); setMenu(null); };

  useEffect(() => {
    fetchCategories().then((rows) => setMenus(menusWithCategories(rows))).catch(() => {});
  }, []);

  useEffect(() => {
    const onDoc = (e) => { if (ref.current && !ref.current.contains(e.target)) close(); };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('pointerdown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  useEffect(() => {
    const nav = ref.current;
    if (!nav) return undefined;
    let dark = false;
    let frame = 0;

    const apply = () => {
      frame = 0;
      const hero = document.querySelector('.hero-banner');
      const inHero = !!hero && hero.getBoundingClientRect().bottom > nav.getBoundingClientRect().bottom;
      setOverHero(!inHero ? '' : window.scrollY <= 4 ? 'top' : 'in');
      if (open || inHero) {
        dark = false;
        setOnDark(false);
        return;
      }
      const { avg, darkShare } = sampleNavContrast(nav);
      if (!dark && (avg < 0.5 || darkShare >= 0.38)) dark = true;
      else if (dark && avg > 0.6 && darkShare < 0.24) dark = false;
      setOnDark(dark);
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(apply);
    };

    apply();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    window.addEventListener('navcontrast', schedule);
    document.addEventListener('load', schedule, true);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      window.removeEventListener('navcontrast', schedule);
      document.removeEventListener('load', schedule, true);
    };
  }, [open]);

  return (
    <header className={'site-nav' + (open ? ' open' : '') + (onDark ? ' on-dark' : '') + (overHero === 'top' ? ' over-hero' : overHero === 'in' ? ' in-hero' : '')} ref={ref}>
      <div className="wrap inner">
        <a className="logo" href="/" onClick={close}>
          <img className="logo-dark" src="/images/logo-black.png" alt="Seam & Crest" />
          <img className="logo-light" src="/images/logo-white.png" alt="" aria-hidden="true" />
        </a>
        <nav className="links" aria-label="Primary">
          {menus.map((m) => {
            const items = m.items || [];
            const isOpen = items.length > 0 && menu === m.label;
            const active = !!current && (m.href === current || items.some(([, href]) => href === current));
            const toggle = () => setMenu(isOpen && !canHover() ? null : m.label);
            return (
              <div
                key={m.label}
                className={'mnu' + (isOpen ? ' open' : '') + (active ? ' active' : '')}
                onMouseEnter={() => { if (items.length && canHover()) setMenu(m.label); }}
                onMouseLeave={() => { if (canHover()) setMenu(null); }}
              >
                <div className="mhead">
                  {m.href ? (
                    <a className="mbtn" href={m.href} onClick={close} aria-current={m.href === current ? 'page' : undefined}>
                      {m.label}
                    </a>
                  ) : (
                    <button type="button" className="mbtn" aria-expanded={isOpen} aria-haspopup="true" onClick={toggle}>
                      {m.label}
                    </button>
                  )}
                  {items.length ? (
                    <button
                      type="button"
                      className="mtog"
                      aria-label={`${isOpen ? 'Hide' : 'Show'} ${m.label} menu`}
                      aria-expanded={isOpen}
                      onClick={toggle}
                    >
                      <Chevron />
                    </button>
                  ) : null}
                </div>
                {items.length ? (
                  <div className="mdrop" role="menu">
                    {items.map(([label, href]) => (
                      <a
                        key={label}
                        href={href}
                        role="menuitem"
                        className={href === current ? 'on' : undefined}
                        onClick={close}
                      >
                        {label}
                      </a>
                    ))}
                  </div>
                ) : null}
              </div>
            );
          })}
          {lab ? null : <a className="btn acc nav-foot" href={DESIGN}>Design your jacket</a>}
        </nav>
        {lab ? (
          <button
            type="button"
            className="btn acc nav-cta cart-btn"
            id="cartBtn"
            onClick={() => store.api?.openCart()}
            aria-label={`Open cart, ${designs.length} items`}
          >
            <BagIcon />
            <span className="nav-text">Cart</span>
            {designs.length > 0 ? <span className="badge" id="badge">{designs.length}</span> : null}
          </button>
        ) : (
          <a className="btn acc nav-cta nav-design" href={DESIGN}>
            Design your jacket
          </a>
        )}
        <AccountNav lab={lab} />
        <button
          className="nav-toggle"
          type="button"
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          <span />
        </button>
      </div>
    </header>
  );
}
