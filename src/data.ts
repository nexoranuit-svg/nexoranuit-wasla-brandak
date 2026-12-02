export type Lang = 'fr' | 'ar' | 'en';
export type T = Record<Lang, string>;

export const K = (n: string) => `${import.meta.env.BASE_URL}kit/${n}.webp`;

export interface Used {
  img: string;
  /** Brandak category the design comes from */
  cat: T;
  /** Original purpose in the pack, when it was repurposed */
  from?: T;
}

export interface Screen {
  id: string;
  name: T;
  why: T;
  used: Used[];
  repurposed?: boolean;
}

const C = {
  onboarding: { fr: "Illustrations d'onboarding", ar: 'رسوم الترحيب', en: 'Onboarding illustrations' },
  tutorial: { fr: 'Tutoriels et aide', ar: 'التعليمات والمساعدة', en: 'Tutorials & help' },
  empty: { fr: 'États vides et erreurs', ar: 'الحالات الفارغة والأخطاء', en: 'Empty states & errors' },
  launch: { fr: "Écrans de lancement et icônes d'appli", ar: 'شاشات الإقلاع والأيقونات', en: 'Launch screens & app icons' },
  illus: { fr: 'Illustrations', ar: 'رسوم توضيحية', en: 'Illustrations' },
  icons: { fr: 'Icônes à recolorer', ar: 'أيقونات قابلة لإعادة التلوين', en: 'Recolourable icons' },
  og: { fr: 'Images OG (aperçus de liens)', ar: 'صور معاينة الروابط (OG)', en: 'OG images (link previews)' },
  qr: { fr: 'QR codes', ar: 'رموز QR', en: 'QR codes' },
  cards: { fr: 'Cartes utilisateur', ar: 'بطاقات المستخدم', en: 'User cards' },
  people: { fr: 'Intervenants, membres, participants', ar: 'المتحدثون والأعضاء والمشاركون', en: 'Speakers, members, attendees' },
  countdown: { fr: 'Étapes et comptes à rebours', ar: 'المراحل والعدّ التنازلي', en: 'Milestones & countdowns' },
  programme: { fr: 'Programme, lieux, infos pratiques', ar: 'البرنامج والأماكن', en: 'Programme, venues, practical info' },
  shared: { fr: 'Partagé en image', ar: 'منشور كصورة', en: 'Shared as an image' },
};

export const SCREENS: Screen[] = [
  {
    id: 'splash',
    name: { fr: 'Lancement', ar: 'الإقلاع', en: 'Launch' },
    why: {
      fr: "Le splash et l'icône d'appli Brandak, générés avec le logo Wasla, s'affichent pendant le chargement : l'appli a l'air finie dès la première seconde.",
      ar: 'شاشة الإقلاع وأيقونة التطبيق من Brandak، المولّدتان بشعار وصلة، تظهران أثناء التحميل، فيبدو التطبيق مكتملاً من الثانية الأولى.',
      en: 'The Brandak splash and app icon, generated with the Wasla logo, show while the app loads: it looks finished from the first second.',
    },
    used: [{ img: K('splash'), cat: C.launch }, { img: K('app-icon'), cat: C.launch }],
  },
  {
    id: 'onboarding',
    name: { fr: 'Onboarding', ar: 'الجولة التعريفية', en: 'Onboarding' },
    why: {
      fr: "Quatre illustrations d'onboarding, aux couleurs Wasla, racontent l'appli en quatre étapes : bienvenue, explorer le campus, partager, être notifié.",
      ar: 'أربع رسوم ترحيبية بألوان وصلة تحكي التطبيق في أربع خطوات: الترحيب، استكشاف الحرم، المشاركة، تلقّي الإشعارات.',
      en: 'Four onboarding illustrations in Wasla colours tell the app in four steps: welcome, explore campus, share, get notified.',
    },
    used: [
      { img: K('onb-welcome'), cat: C.onboarding },
      { img: K('onb-explore'), cat: C.onboarding },
      { img: K('onb-share'), cat: C.onboarding },
      { img: K('onb-notify'), cat: C.onboarding },
    ],
  },
  {
    id: 'home',
    name: { fr: 'Accueil', ar: 'الرئيسية', en: 'Home' },
    why: {
      fr: "Les cartes d'événements portent des illustrations Brandak, et la barre d'onglets utilise les icônes à recolorer du pack, découpées et teintées.",
      ar: 'بطاقات الفعاليات تحمل رسوماً من Brandak، وشريط التبويب يستخدم أيقونات الحزمة القابلة لإعادة التلوين بعد قصّها وتلوينها.',
      en: "Event cards carry Brandak illustrations, and the tab bar uses the pack's recolourable icons, sliced and tinted.",
    },
    used: [
      { img: K('art-planning'), cat: C.illus },
      { img: K('art-ideas'), cat: C.illus },
      { img: K('art-places'), cat: C.illus },
      { img: K('icon-sheet'), cat: C.icons },
    ],
  },
  {
    id: 'search',
    name: { fr: 'Recherche vide', ar: 'بحث بلا نتائج', en: 'Empty search' },
    why: {
      fr: "Quand une recherche ne donne rien, l'état vide Brandak remplace un écran blanc et propose une action.",
      ar: 'حين لا يعطي البحث نتيجة، تحلّ حالة Brandak الفارغة محل الشاشة البيضاء وتقترح إجراءً.',
      en: 'When a search finds nothing, the Brandak empty state replaces a blank screen and offers an action.',
    },
    used: [{ img: K('empty-search'), cat: C.empty }],
  },
  {
    id: 'messages',
    name: { fr: 'Messages vides', ar: 'رسائل فارغة', en: 'Empty inbox' },
    why: {
      fr: "Boîte de réception vide : l'illustration « messages » invite à écrire à son premier camarade.",
      ar: 'صندوق رسائل فارغ: رسم «الرسائل» يدعو إلى مراسلة أول زميل.',
      en: 'Empty inbox: the "messages" illustration invites you to write to your first classmate.',
    },
    used: [{ img: K('empty-messages'), cat: C.empty }],
  },
  {
    id: 'offline',
    name: { fr: 'Hors ligne', ar: 'دون اتصال', en: 'Offline' },
    why: {
      fr: "Le réseau du campus coupe ? L'écran hors ligne Brandak explique la situation et garde l'identité de l'appli.",
      ar: 'انقطعت شبكة الحرم؟ شاشة Brandak لعدم الاتصال تشرح الوضع وتحافظ على هوية التطبيق.',
      en: "Campus Wi-Fi drops? The Brandak offline screen explains it and keeps the app's identity.",
    },
    used: [{ img: K('offline'), cat: C.empty }],
  },
  {
    id: 'notfound',
    name: { fr: 'Lien introuvable', ar: 'رابط غير موجود', en: 'Link not found' },
    why: {
      fr: "Un lien partagé pointe vers un événement supprimé : la page 404 Brandak ramène vers l'accueil.",
      ar: 'رابط مشارَك يشير إلى فعالية محذوفة: صفحة 404 من Brandak تعيد المستخدم إلى الرئيسية.',
      en: 'A shared link points to a deleted event: the Brandak 404 page brings you back home.',
    },
    used: [{ img: K('err-404'), cat: C.empty }],
  },
  {
    id: 'help',
    name: { fr: 'Aide', ar: 'المساعدة', en: 'Help' },
    why: {
      fr: "La page d'aide combine trois designs du pack « Tutoriels et aide » : centre d'aide, FAQ et astuce.",
      ar: 'صفحة المساعدة تجمع ثلاثة تصاميم من فئة «التعليمات والمساعدة»: مركز المساعدة والأسئلة الشائعة ونصيحة.',
      en: 'The help page combines three designs from "Tutorials & help": help centre, FAQ and a tip.',
    },
    used: [{ img: K('help'), cat: C.tutorial }, { img: K('faq'), cat: C.tutorial }, { img: K('tip'), cat: C.tutorial }],
  },
  {
    id: 'profile',
    name: { fr: 'Profil', ar: 'الملف الشخصي', en: 'Profile' },
    why: {
      fr: "La carte « J'y serai » du kit événement devient la carte de profil de l'étudiant, et le badge « Premier pas » récompense sa première inscription.",
      ar: 'بطاقة «J\'y serai» من حزمة الفعاليات تصبح بطاقة الملف الشخصي للطالب، وشارة «Premier pas» تكافئ أول تسجيل له.',
      en: 'The event kit\'s "J\'y serai" card becomes the student\'s profile card, and the "Premier pas" badge rewards their first sign-up.',
    },
    repurposed: true,
    used: [
      { img: K('attend-frame'), cat: C.people, from: { fr: "Annonce « Je participe à… »", ar: 'إعلان «أشارك في…»', en: '"I\'m attending…" post' } },
      { img: K('badge'), cat: C.illus },
    ],
  },
  {
    id: 'event',
    name: { fr: 'Hackathon', ar: 'الهاكاثون', en: 'Hackathon' },
    why: {
      fr: "Le compte à rebours du pack devient un minuteur en direct pour la Nuit de l'Info, et le programme affiche les étapes de la nuit.",
      ar: 'العدّ التنازلي في الحزمة يصبح مؤقتاً حياً لليلة المعلوماتية، والبرنامج يعرض مراحل الليلة.',
      en: "The pack's countdown becomes a live timer for the Nuit de l'Info, and the programme shows the night's steps.",
    },
    repurposed: true,
    used: [
      { img: K('countdown'), cat: C.countdown, from: { fr: 'Visuel de compte à rebours à publier', ar: 'منشور عدّ تنازلي', en: 'Countdown post' } },
      { img: K('agenda'), cat: C.programme },
    ],
  },
  {
    id: 'qr',
    name: { fr: 'Ajouter un ami', ar: 'إضافة صديق', en: 'Add a friend' },
    why: {
      fr: "La carte QR Brandak sert d'écran « Scanne-moi » : on montre son téléphone pour qu'un camarade vous ajoute.",
      ar: 'بطاقة QR من Brandak تصبح شاشة «امسحني»: تُري هاتفك لزميلك فيضيفك.',
      en: 'The Brandak QR card becomes a "Scan me" screen: show your phone and a classmate adds you.',
    },
    repurposed: true,
    used: [{ img: K('qr-card'), cat: C.qr, from: { fr: 'Affiche QR à imprimer', ar: 'ملصق QR للطباعة', en: 'Printable QR card' } }],
  },
  {
    id: 'share',
    name: { fr: 'Partage', ar: 'المشاركة', en: 'Sharing' },
    why: {
      fr: "Quand on partage Wasla dans une messagerie, c'est l'image Open Graph Brandak qui s'affiche — pas un lien nu.",
      ar: 'حين يُشارك رابط وصلة في تطبيق مراسلة تظهر صورة Open Graph من Brandak، لا رابط مجرّد.',
      en: 'When Wasla is shared in a messenger, the Brandak Open Graph image shows — not a bare link.',
    },
    used: [{ img: K('og-home'), cat: C.og }, { img: K('share-post'), cat: C.shared }],
  },
  {
    id: 'success',
    name: { fr: 'Inscription confirmée', ar: 'تأكيد التسجيل', en: 'Sign-up confirmed' },
    why: {
      fr: "Après une inscription, l'illustration « envoyé » confirme l'action ; le trophée récompense l'équipe à la fin de la nuit.",
      ar: 'بعد التسجيل يؤكّد رسم «تم الإرسال» العملية، والكأس تكافئ الفريق في نهاية الليلة.',
      en: 'After signing up, the "sent" illustration confirms it; the trophy rewards the team at the end of the night.',
    },
    used: [{ img: K('sent'), cat: C.empty }, { img: K('trophy'), cat: C.illus }],
  },
];

export const STR = {
  fr: {
    tag: "Défi Brandak · Nuit de l'Info 2026",
    title: 'Une appli pro, sans designer.',
    lead: "Wasla est une appli de campus pour les étudiants de la FST de Nouakchott. Nous avons importé son logo une seule fois dans Brandak : les 200 designs du pack sont sortis à ses couleurs. Voici où chacun vit dans l'appli.",
    try: "Essayez l'appli",
    stats: [['200', 'designs générés'], ['1', 'logo importé'], ['13', "écrans dans l'appli"], ['0', 'designer']],
    demo: "L'appli, écran par écran",
    demoLead: "Touchez les écrans du téléphone ou choisissez-en un : à droite, le design Brandak utilisé et pourquoi.",
    design: 'Design Brandak utilisé',
    category: 'Catégorie',
    repurposed: 'Détourné',
    from: "À l'origine",
    detTitle: 'Détournements',
    detLead: "Le pack est pensé pour un événement. Nous avons détourné ses designs pour qu'ils deviennent des écrans d'appli.",
    galTitle: 'Tous les designs Brandak dans Wasla',
    howTitle: 'Comment on a fait',
    how: [
      ['Importer le logo', 'Le logo Wasla (clair, sombre, symbole) importé une fois dans Brandak.'],
      ['Régler la marque', 'Couleurs teal, safran, encre et sable ; nom et slogan « Votre campus, connecté ».'],
      ['Télécharger', 'Les 200 designs du pack sont redessinés automatiquement à nos couleurs.'],
      ['Intégrer', "Chaque design est placé là où il sert : onboarding, états vides, aide, profil, partage."],
    ],
    next: 'Suivant',
    start: 'Commencer',
    skip: 'Passer',
    nav: ['Accueil', 'Recherche', 'Messages', 'Profil'],
    foot: "Projet réalisé pour le défi Brandak de la Nuit de l'Info 2026 · hub FST – Université de Nouakchott.",
  },
  ar: {
    tag: 'تحدي Brandak · ليلة المعلوماتية 2026',
    title: 'تطبيق احترافي، دون مصمّم.',
    lead: 'وصلة تطبيق لطلاب كلية العلوم والتقنيات في نواكشوط. استوردنا شعاره مرة واحدة في Brandak، فخرجت تصاميم الحزمة الـ200 بألوانه. وهنا أين يعيش كل تصميم داخل التطبيق.',
    try: 'جرّب التطبيق',
    stats: [['200', 'تصميم مولَّد'], ['1', 'شعار مستورد'], ['13', 'شاشة في التطبيق'], ['0', 'مصمّم']],
    demo: 'التطبيق شاشةً بشاشة',
    demoLead: 'المس شاشات الهاتف أو اختر واحدة: على الجانب يظهر تصميم Brandak المستخدم وسبب اختياره.',
    design: 'تصميم Brandak المستخدم',
    category: 'الفئة',
    repurposed: 'أُعيد توظيفه',
    from: 'في الأصل',
    detTitle: 'إعادة التوظيف',
    detLead: 'الحزمة مصمَّمة لفعالية. أعدنا توظيف تصاميمها لتصبح شاشات تطبيق.',
    galTitle: 'كل تصاميم Brandak في وصلة',
    howTitle: 'كيف أنجزناه',
    how: [
      ['استيراد الشعار', 'شعار وصلة (فاتح وداكن ورمز) استُورد مرة واحدة في Brandak.'],
      ['ضبط العلامة', 'ألوان الأزرق المخضر والزعفراني والحبري والرملي، والاسم والشعار النصي «حرمك الجامعي، متصل».'],
      ['التنزيل', 'أُعيد رسم تصاميم الحزمة الـ200 تلقائياً بألواننا.'],
      ['الدمج', 'وُضع كل تصميم حيث يفيد: الترحيب، الحالات الفارغة، المساعدة، الملف الشخصي، المشاركة.'],
    ],
    next: 'التالي',
    start: 'ابدأ',
    skip: 'تخطٍّ',
    nav: ['الرئيسية', 'البحث', 'الرسائل', 'الملف'],
    foot: 'مشروع أُنجز لتحدي Brandak في ليلة المعلوماتية 2026 · مركز كلية العلوم والتقنيات – جامعة نواكشوط.',
  },
  en: {
    tag: "Brandak challenge · Nuit de l'Info 2026",
    title: 'A pro app, no designer.',
    lead: "Wasla is a campus app for students of FST Nouakchott. We imported its logo into Brandak once, and all 200 designs in the pack came out in its colours. Here is where each one lives in the app.",
    try: 'Try the app',
    stats: [['200', 'designs generated'], ['1', 'logo imported'], ['13', 'app screens'], ['0', 'designers']],
    demo: 'The app, screen by screen',
    demoLead: 'Tap through the phone or pick a screen: alongside, the Brandak design used and why.',
    design: 'Brandak design used',
    category: 'Category',
    repurposed: 'Repurposed',
    from: 'Originally',
    detTitle: 'Repurposing',
    detLead: 'The pack is made for an event. We repurposed its designs into app screens.',
    galTitle: 'Every Brandak design in Wasla',
    howTitle: 'How we did it',
    how: [
      ['Import the logo', 'The Wasla logo (light, dark, symbol) imported once into Brandak.'],
      ['Set the brand', 'Teal, saffron, ink and sand; name and slogan "Your campus, connected".'],
      ['Download', 'All 200 designs in the pack are redrawn in our colours automatically.'],
      ['Integrate', 'Each design goes where it helps: onboarding, empty states, help, profile, sharing.'],
    ],
    next: 'Next',
    start: 'Get started',
    skip: 'Skip',
    nav: ['Home', 'Search', 'Messages', 'Profile'],
    foot: "Built for the Brandak challenge, Nuit de l'Info 2026 · FST hub – University of Nouakchott.",
  },
};
