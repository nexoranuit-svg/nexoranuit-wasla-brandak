import { useEffect, useState } from 'react';
import { K, type Lang } from './data';

const ICO = (i: number) => `${import.meta.env.BASE_URL}kit/ico-${i}.webp`;
const LOGO = `${import.meta.env.BASE_URL}brand/logo-light.png`;

const P = {
  fr: {
    onb: [
      ['Bienvenue sur Wasla', 'Ton campus, tes camarades et tes événements au même endroit.'],
      ['Explore le campus', 'Clubs, ateliers, salles : trouve ce qui se passe près de toi.'],
      ['Partage avec ta promo', 'Invite tes amis en un geste et construisez votre équipe.'],
      ['Ne rate rien', 'Rappels avant chaque événement, en temps réel.'],
    ],
    hello: 'Salut Aziz 👋',
    today: "Aujourd'hui sur le campus",
    events: [
      ["Nuit de l'Info", 'Jeu. 3 déc · 16h39', 'Amphi A'],
      ['Club IA', 'Ven. 4 déc · 10h', 'Salle 12'],
      ['Visite du FabLab', 'Sam. 5 déc · 9h', 'Bât. C'],
    ],
    search: 'Rechercher',
    query: 'cours de robotique 2031',
    noRes: 'Aucun résultat',
    noResT: 'Essaie un autre mot-clé ou explore les clubs.',
    seeClubs: 'Voir les clubs',
    inbox: 'Messages',
    noMsg: 'Pas encore de messages',
    noMsgT: 'Écris à un camarade pour commencer.',
    newMsg: 'Nouveau message',
    off: 'Pas de connexion',
    offT: 'Le Wi-Fi du campus semble coupé. Tes données seront synchronisées au retour du réseau.',
    retry: 'Réessayer',
    nf: 'Événement introuvable',
    nfT: "Ce lien pointe vers un événement qui n'existe plus.",
    home: "Retour à l'accueil",
    help: "Centre d'aide",
    helpT: "Une question sur l'appli ? On répond en moins de 2 minutes.",
    faq: ['Comment rejoindre une équipe ?', 'Comment ajouter un ami ?', 'Où voir mes inscriptions ?'],
    tip: 'Astuce : touche longuement un événement pour le partager.',
    profile: 'Mon profil',
    stats: [['3', 'événements'], ['12', 'amis'], ['1', 'badge']],
    badge: 'Badge « Premier pas » débloqué',
    hack: 'Nuit de l’Info — en direct',
    left: 'restant',
    steps: [['16h39', 'Lancement du sujet'], ['21h00', 'Pizza de la nuit'], ['00h00', 'Défis partenaires'], ['08h04', 'Rendu final']],
    scan: 'Scanne-moi',
    scanT: 'Montre ce code à un camarade pour qu’il t’ajoute.',
    chat: 'Groupe L3 Info',
    msg1: 'Vous avez vu la nouvelle appli du campus ?',
    msg2: 'Oui ! Lien ici 👇',
    done: 'Inscription confirmée !',
    doneT: "Tu es inscrit à la Nuit de l'Info. Rendez-vous jeudi à 16h39.",
    cal: 'Ajouter au calendrier',
  },
  ar: {
    onb: [
      ['مرحباً بك في وصلة', 'حرمك الجامعي وزملاؤك وفعالياتك في مكان واحد.'],
      ['استكشف الحرم', 'نوادٍ وورشات وقاعات: اعرف ما يحدث قربك.'],
      ['شارك دفعتك', 'ادعُ أصدقاءك بلمسة وكوّنوا فريقكم.'],
      ['لا يفوتك شيء', 'تذكيرات قبل كل فعالية في الوقت الحقيقي.'],
    ],
    hello: 'أهلاً عزيز 👋',
    today: 'اليوم في الحرم',
    events: [
      ['ليلة المعلوماتية', 'الخميس 3 ديسمبر · 16:39', 'المدرج A'],
      ['نادي الذكاء الاصطناعي', 'الجمعة 4 ديسمبر · 10:00', 'القاعة 12'],
      ['زيارة FabLab', 'السبت 5 ديسمبر · 9:00', 'المبنى C'],
    ],
    search: 'بحث',
    query: 'درس الروبوتات 2031',
    noRes: 'لا توجد نتائج',
    noResT: 'جرّب كلمة أخرى أو تصفّح النوادي.',
    seeClubs: 'عرض النوادي',
    inbox: 'الرسائل',
    noMsg: 'لا رسائل بعد',
    noMsgT: 'راسل زميلاً لتبدأ.',
    newMsg: 'رسالة جديدة',
    off: 'لا يوجد اتصال',
    offT: 'يبدو أن شبكة الحرم منقطعة. ستُزامَن بياناتك عند عودة الشبكة.',
    retry: 'إعادة المحاولة',
    nf: 'الفعالية غير موجودة',
    nfT: 'هذا الرابط يشير إلى فعالية لم تعد موجودة.',
    home: 'العودة إلى الرئيسية',
    help: 'مركز المساعدة',
    helpT: 'سؤال عن التطبيق؟ نجيب في أقل من دقيقتين.',
    faq: ['كيف أنضم إلى فريق؟', 'كيف أضيف صديقاً؟', 'أين أرى تسجيلاتي؟'],
    tip: 'نصيحة: اضغط مطوّلاً على فعالية لمشاركتها.',
    profile: 'ملفي',
    stats: [['3', 'فعاليات'], ['12', 'صديقاً'], ['1', 'شارة']],
    badge: 'فُتحت شارة «Premier pas»',
    hack: 'ليلة المعلوماتية — مباشر',
    left: 'متبقٍّ',
    steps: [['16:39', 'إطلاق الموضوع'], ['21:00', 'بيتزا الليلة'], ['00:00', 'تحديات الشركاء'], ['08:04', 'التسليم النهائي']],
    scan: 'امسحني',
    scanT: 'أرِ هذا الرمز لزميلك ليضيفك.',
    chat: 'مجموعة L3 معلوماتية',
    msg1: 'هل رأيتم تطبيق الحرم الجديد؟',
    msg2: 'نعم! الرابط هنا 👇',
    done: 'تم تأكيد التسجيل!',
    doneT: 'أنت مسجّل في ليلة المعلوماتية. موعدنا الخميس 16:39.',
    cal: 'إضافة إلى التقويم',
  },
  en: {
    onb: [
      ['Welcome to Wasla', 'Your campus, classmates and events in one place.'],
      ['Explore campus', "Clubs, workshops, rooms: see what's happening near you."],
      ['Share with your class', 'Invite friends in one tap and build your team.'],
      ['Never miss a thing', 'Real-time reminders before every event.'],
    ],
    hello: 'Hi Aziz 👋',
    today: 'Today on campus',
    events: [
      ["Nuit de l'Info", 'Thu 3 Dec · 4:39 pm', 'Hall A'],
      ['AI Club', 'Fri 4 Dec · 10 am', 'Room 12'],
      ['FabLab tour', 'Sat 5 Dec · 9 am', 'Bldg C'],
    ],
    search: 'Search',
    query: 'robotics class 2031',
    noRes: 'No results',
    noResT: 'Try another keyword or browse clubs.',
    seeClubs: 'Browse clubs',
    inbox: 'Messages',
    noMsg: 'No messages yet',
    noMsgT: 'Write to a classmate to get started.',
    newMsg: 'New message',
    off: "You're offline",
    offT: 'Campus Wi-Fi seems down. Your data will sync when the network is back.',
    retry: 'Try again',
    nf: 'Event not found',
    nfT: 'This link points to an event that no longer exists.',
    home: 'Back to home',
    help: 'Help centre',
    helpT: 'A question about the app? We answer in under 2 minutes.',
    faq: ['How do I join a team?', 'How do I add a friend?', 'Where are my sign-ups?'],
    tip: 'Tip: long-press an event to share it.',
    profile: 'My profile',
    stats: [['3', 'events'], ['12', 'friends'], ['1', 'badge']],
    badge: '"Premier pas" badge unlocked',
    hack: "Nuit de l'Info — live",
    left: 'left',
    steps: [['4:39 pm', 'Topic revealed'], ['9:00 pm', 'Midnight pizza'], ['12:00 am', 'Partner challenges'], ['8:04 am', 'Final submission']],
    scan: 'Scan me',
    scanT: 'Show this code to a classmate so they can add you.',
    chat: 'L3 CS group',
    msg1: 'Have you seen the new campus app?',
    msg2: 'Yes! Link here 👇',
    done: 'Sign-up confirmed!',
    doneT: "You're registered for the Nuit de l'Info. See you Thursday at 4:39 pm.",
    cal: 'Add to calendar',
  },
};

function Countdown() {
  const end = new Date('2026-12-04T08:04:00+00:00').getTime();
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  let s = Math.max(0, Math.floor((end - now) / 1000));
  const h = Math.floor(s / 3600); s -= h * 3600;
  const m = Math.floor(s / 60); s -= m * 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return <span dir="ltr">{pad(Math.min(h, 99))}:{pad(m)}:{pad(s)}</span>;
}

const NAV_ICONS = [1, 2, 5, 4]; // home, search, messages, profile (tiles of the Brandak icon sheet)
const NAV_TARGET = ['home', 'search', 'messages', 'profile'];

export function Phone({ screen, lang, go, navLabels, next, start, skip }: {
  screen: string;
  lang: Lang;
  go: (id: string) => void;
  navLabels: string[];
  next: string;
  start: string;
  skip: string;
}) {
  const t = P[lang];
  const [step, setStep] = useState(0);
  useEffect(() => { if (screen === 'onboarding') setStep(0); }, [screen]);
  const onb = ['onb-welcome', 'onb-explore', 'onb-share', 'onb-notify'];
  const tabbed = ['home', 'search', 'messages', 'profile', 'help', 'event', 'qr', 'share', 'notfound', 'offline', 'success'].includes(screen);

  const Head = ({ title }: { title: string }) => (
    <div className="ph-head">
      <img src={LOGO} alt="Wasla" className="ph-logo" />
      <span>{title}</span>
    </div>
  );
  const State = ({ img, title, text, cta, onCta }: { img: string; title: string; text: string; cta: string; onCta: () => void }) => (
    <div className="ph-state">
      <img src={img} alt="" />
      <b>{title}</b>
      <p>{text}</p>
      <button className="ph-btn" onClick={onCta}>{cta}</button>
    </div>
  );

  let body: React.ReactNode = null;
  switch (screen) {
    case 'splash':
      body = (
        <button className="ph-splash" onClick={() => go('onboarding')} aria-label={next}>
          <img src={K('splash')} alt="" />
        </button>
      );
      break;
    case 'onboarding':
      body = (
        <div className="ph-onb">
          <button className="ph-skip" onClick={() => go('home')}>{skip}</button>
          <img src={K(onb[step])} alt="" />
          <b>{t.onb[step][0]}</b>
          <p>{t.onb[step][1]}</p>
          <div className="ph-dots">{onb.map((_, i) => <span key={i} className={i === step ? 'on' : ''} />)}</div>
          <button className="ph-btn wide" onClick={() => (step < 3 ? setStep(step + 1) : go('home'))}>{step < 3 ? next : start}</button>
        </div>
      );
      break;
    case 'home':
      body = (
        <div className="ph-scroll">
          <Head title={t.hello} />
          <h4>{t.today}</h4>
          {t.events.map((e, i) => (
            <button key={i} className="ph-event" onClick={() => go(i === 0 ? 'event' : 'success')}>
              <img src={K(['art-planning', 'art-ideas', 'art-places'][i])} alt="" />
              <span><b>{e[0]}</b><small>{e[1]}</small><small>{e[2]}</small></span>
            </button>
          ))}
          <div className="ph-links">
            <button onClick={() => go('help')}>?</button>
            <button onClick={() => go('qr')}><img src={ICO(13)} alt="" /></button>
            <button onClick={() => go('share')}><img src={ICO(6)} alt="" /></button>
          </div>
        </div>
      );
      break;
    case 'search':
      body = (
        <div className="ph-scroll">
          <Head title={t.search} />
          <div className="ph-search"><img src={ICO(2)} alt="" /><span>{t.query}</span></div>
          <State img={K('empty-search')} title={t.noRes} text={t.noResT} cta={t.seeClubs} onCta={() => go('home')} />
        </div>
      );
      break;
    case 'messages':
      body = (
        <div className="ph-scroll">
          <Head title={t.inbox} />
          <State img={K('empty-messages')} title={t.noMsg} text={t.noMsgT} cta={t.newMsg} onCta={() => go('share')} />
        </div>
      );
      break;
    case 'offline':
      body = (
        <div className="ph-scroll">
          <Head title="Wasla" />
          <State img={K('offline')} title={t.off} text={t.offT} cta={t.retry} onCta={() => go('home')} />
        </div>
      );
      break;
    case 'notfound':
      body = (
        <div className="ph-scroll">
          <Head title="Wasla" />
          <State img={K('err-404')} title={t.nf} text={t.nfT} cta={t.home} onCta={() => go('home')} />
        </div>
      );
      break;
    case 'help':
      body = (
        <div className="ph-scroll">
          <Head title={t.help} />
          <img className="ph-hero" src={K('help')} alt="" />
          <p className="ph-p">{t.helpT}</p>
          <img className="ph-faqimg" src={K('faq')} alt="" />
          {t.faq.map((q) => <div key={q} className="ph-faq">{q}<span>›</span></div>)}
          <div className="ph-tip"><img src={K('tip')} alt="" />{t.tip}</div>
        </div>
      );
      break;
    case 'profile':
      body = (
        <div className="ph-scroll">
          <Head title={t.profile} />
          <img className="ph-card" src={K('attend-frame')} alt="" />
          <div className="ph-stats">{t.stats.map(([n, l]) => <span key={l}><b>{n}</b>{l}</span>)}</div>
          <div className="ph-badge"><img src={K('badge')} alt="" />{t.badge}</div>
        </div>
      );
      break;
    case 'event':
      body = (
        <div className="ph-scroll">
          <Head title={t.hack} />
          <div className="ph-count">
            <img src={K('countdown')} alt="" />
            <div className="ph-timer"><Countdown /><small>{t.left}</small></div>
          </div>
          <ol className="ph-steps">{t.steps.map(([h, l]) => <li key={h}><b dir="ltr">{h}</b>{l}</li>)}</ol>
          <img className="ph-hero" src={K('agenda')} alt="" />
        </div>
      );
      break;
    case 'qr':
      body = (
        <div className="ph-scroll">
          <Head title={t.scan} />
          <img className="ph-qr" src={K('qr-card')} alt="" />
          <p className="ph-p">{t.scanT}</p>
        </div>
      );
      break;
    case 'share':
      body = (
        <div className="ph-scroll ph-chat">
          <div className="ph-chathead">{t.chat}</div>
          <div className="bubble">{t.msg1}</div>
          <div className="bubble me">{t.msg2}</div>
          <div className="bubble me og">
            <img src={K('og-home')} alt="" />
            <b>Wasla — Votre campus, connecté</b>
            <small dir="ltr">wasla.app</small>
          </div>
          <img className="ph-post" src={K('share-post')} alt="" />
        </div>
      );
      break;
    case 'success':
      body = (
        <div className="ph-scroll">
          <Head title="Wasla" />
          <State img={K('sent')} title={t.done} text={t.doneT} cta={t.cal} onCta={() => go('event')} />
          <img className="ph-trophy" src={K('trophy')} alt="" />
        </div>
      );
      break;
  }

  return (
    <div className="phone" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <div className="ph-notch" />
      <div className="ph-status" dir="ltr"><span>9:41</span><span>●●● 5G ▮</span></div>
      <div className="ph-screen" key={screen + step}>{body}</div>
      {tabbed && (
        <nav className="ph-tabs">
          {NAV_ICONS.map((ic, i) => (
            <button key={i} className={screen === NAV_TARGET[i] ? 'on' : ''} onClick={() => go(NAV_TARGET[i])}>
              <img src={ICO(ic)} alt="" />
              <span>{navLabels[i]}</span>
            </button>
          ))}
        </nav>
      )}
    </div>
  );
}
