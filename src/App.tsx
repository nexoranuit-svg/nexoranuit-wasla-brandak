import { useEffect, useMemo, useState } from 'react';
import { SCREENS, STR, K, type Lang } from './data';
import { Phone } from './Phone';
import { DesignStudio } from './DesignStudio';

const B = import.meta.env.BASE_URL;

function initialLang(): Lang {
  try {
    const s = localStorage.getItem('wasla.lang');
    if (s === 'fr' || s === 'ar' || s === 'en') return s;
  } catch { /* ignore */ }
  const n = (navigator.language || 'fr').slice(0, 2);
  return n === 'ar' ? 'ar' : n === 'en' ? 'en' : 'fr';
}

export default function App() {
  const [lang, setLang] = useState<Lang>(initialLang);
  const [screen, setScreen] = useState('splash');
  const t = STR[lang];
  const cur = SCREENS.find((s) => s.id === screen)!;

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    try { localStorage.setItem('wasla.lang', lang); } catch { /* ignore */ }
  }, [lang]);

  const gallery = useMemo(() => {
    const seen = new Map<string, { img: string; cat: string; screens: string[] }>();
    for (const s of SCREENS)
      for (const u of s.used) {
        const g = seen.get(u.img) ?? { img: u.img, cat: u.cat[lang], screens: [] };
        g.screens.push(s.name[lang]);
        seen.set(u.img, g);
      }
    return [...seen.values()];
  }, [lang]);

  const go = (id: string) => setScreen(id);

  return (
    <>
      <header className="top">
        <div className="wrap top-in">
          <img src={`${B}brand/logo-light.png`} alt="Wasla" className="top-logo" />
          <span className="pill">× Brandak</span>
          <div className="langs" role="group" aria-label="Langue">
            {(['fr', 'ar', 'en'] as Lang[]).map((l) => (
              <button key={l} className={l === lang ? 'on' : ''} onClick={() => setLang(l)} lang={l}>
                {l === 'fr' ? 'FR' : l === 'ar' ? 'عربي' : 'EN'}
              </button>
            ))}
          </div>
        </div>
      </header>

      <section className="hero">
        <div className="wrap hero-in">
          <div className="hero-copy">
            <span className="eyebrow">{t.tag}</span>
            <h1>{t.title}</h1>
            <p className="lead">{t.lead}</p>
            <div className="stats">
              {t.stats.map(([n, l]) => (
                <div key={l}><b>{n}</b><span>{l}</span></div>
              ))}
            </div>
            <a className="cta" href="#demo">{t.try} ↓</a>
          </div>
          <div className="hero-art">
            <img src={K('og-home')} alt="" className="hero-og" />
            <img src={K('app-icon')} alt="" className="hero-icon" />
          </div>
        </div>
      </section>

      <section id="demo" className="demo">
        <div className="wrap">
          <h2>{t.demo}</h2>
          <p className="sub">{t.demoLead}</p>
          <div className="demo-grid">
            <ol className="chips">
              {SCREENS.map((s, i) => (
                <li key={s.id}>
                  <button className={s.id === screen ? 'on' : ''} onClick={() => go(s.id)}>
                    <span className="num">{String(i + 1).padStart(2, '0')}</span>
                    {s.name[lang]}
                    {s.repurposed && <span className="tag">{t.repurposed}</span>}
                  </button>
                </li>
              ))}
            </ol>
            <div className="phone-col">
              <Phone screen={screen} lang={lang} go={go} navLabels={t.nav} next={t.next} start={t.start} skip={t.skip} />
            </div>
            <aside className="note" aria-live="polite">
              <span className="eyebrow">{t.design}</span>
              <h3>{cur.name[lang]} {cur.repurposed && <span className="tag">{t.repurposed}</span>}</h3>
              <p>{cur.why[lang]}</p>
              <div className="used">
                {cur.used.map((u) => (
                  <figure key={u.img}>
                    <img src={u.img} alt="" />
                    <figcaption>
                      <small>{t.category}</small>
                      <b>{u.cat[lang]}</b>
                      {u.from && <><small>{t.from}</small><b>{u.from[lang]}</b></>}
                    </figcaption>
                  </figure>
                ))}
              </div>
            </aside>
          </div>
        </div>
      </section>

      <DesignStudio lang={lang} />

      <section className="det">
        <div className="wrap">
          <h2>{t.detTitle}</h2>
          <p className="sub">{t.detLead}</p>
          <div className="det-grid">
            {SCREENS.filter((s) => s.repurposed).map((s) => {
              const u = s.used.find((x) => x.from)!;
              return (
                <button key={s.id} className="det-card" onClick={() => { go(s.id); document.getElementById('demo')?.scrollIntoView({ behavior: 'smooth' }); }}>
                  <img src={u.img} alt="" />
                  <div>
                    <small>{t.from}</small>
                    <b>{u.from![lang]}</b>
                    <span className="arrow">{lang === 'ar' ? '←' : '→'}</span>
                    <b className="to">{s.name[lang]}</b>
                    <p>{s.why[lang]}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section className="how">
        <div className="wrap">
          <h2>{t.howTitle}</h2>
          <ol className="how-steps">
            {t.how.map(([h, p], i) => (
              <li key={h}>
                <span className="num">{i + 1}</span>
                <b>{h}</b>
                <p>{p}</p>
              </li>
            ))}
          </ol>
          <div className="brandrow">
            <img src={`${B}brand/logo-light.png`} alt="Wasla" />
            <div className="swatches">
              {['#0E7C7B', '#F2A541', '#10233A', '#F6EFE3'].map((c) => (
                <span key={c} style={{ background: c }}><code dir="ltr">{c}</code></span>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="gal">
        <div className="wrap">
          <h2>{t.galTitle} <span className="count">({gallery.length})</span></h2>
          <div className="gal-grid">
            {gallery.map((g) => (
              <figure key={g.img}>
                <img src={g.img} alt="" loading="lazy" />
                <figcaption><b>{g.screens.join(' · ')}</b><small>{g.cat}</small></figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <footer className="foot">
        <div className="wrap">
          <img src={`${B}brand/logo-dark.png`} alt="Wasla" />
          <p>{t.foot}</p>
        </div>
      </footer>
    </>
  );
}
