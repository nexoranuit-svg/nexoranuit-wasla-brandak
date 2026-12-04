/* ==========================================================
   i18n : système de traduction centralisé (français / arabe).
   - Une seule page HTML : les textes portent data-i18n="clé"
     (contenu) ou data-i18n-attr="attr:clé;attr:clé" (attributs).
   - PG.i18n.t('clé', {var}) pour les textes générés en JS.
   - Langue : localStorage › langue du navigateur › français.
   - Changement instantané, sans rechargement ; RTL pour l'arabe.
   Les traductions sont des chaînes de confiance (pas d'entrée
   utilisateur), d'où l'usage d'innerHTML pour garder <code>/<kbd>.
   ========================================================== */
window.PG = window.PG || {};

(function () {
  const STORE = 'pingu.lang';
  const LANGS = ['fr', 'ar', 'en'];   // l'anglais est rempli par i18n-en.js

  const dict = {
    /* ============================ FRANÇAIS ============================ */
    fr: {
      'meta.description': "Pingu: HTML Adventure — Nuit de l'Info 2026, défi « Le pingouin prend la page ! » (KPS). Un jeu où les éléments HTML de la page deviennent le monde.",
      'lang.label': 'Langue',
      'lang.fr': 'Français',
      'lang.ar': 'العربية',
      'lang.changed': 'Langue : <b>Français</b>',

      'aria.game': 'Zone de jeu',
      'aria.menu': 'Menu principal',
      'aria.pause': 'Pause',
      'aria.gameover': 'Partie terminée',
      'aria.victory': 'Victoire',

      /* HUD */
      'hud.score': 'Score', 'hud.lives': 'Vies', 'hud.fish': 'Poissons', 'hud.level': 'Niveau', 'hud.time': 'Temps',
      'hud.progress': 'Progression dans la page',
      'hud.inspect.title': 'Mode inspecteur (I)', 'hud.inspect.aria': 'Mode inspecteur',
      'hud.sound.title': 'Son (M)', 'hud.sound.aria': 'Activer ou couper le son',
      'hud.pause.title': 'Pause (Échap)', 'hud.pause.aria': 'Pause',

      /* tactile */
      'touch.left': 'Gauche', 'touch.right': 'Droite', 'touch.up': 'Monter', 'touch.down': 'Descendre',
      'touch.jump': 'Sauter', 'touch.jumpLabel': 'SAUT',
      'rotate': 'Tourne ton téléphone pour un meilleur confort ↻',

      /* menu */
      'menu.pinguTitle': 'Clique-moi !',
      'menu.kicker': "Nuit de l'Info 2026 · Défi KPS",
      'menu.pitch': "Cette page vient de se faire envahir par un pingouin. Chaque <code>&lt;div&gt;</code>, <code>&lt;button&gt;</code>, <code>&lt;input&gt;</code> et <code>&lt;ul&gt;</code> devient une partie du monde. Saute, nage, grimpe… et ramène Pingu jusqu'au bas de la page&nbsp;!",
      'menu.play': '▶ Jouer',
      'menu.howto': 'Comment jouer',
      'menu.levels': 'Pages débloquées :',
      'menu.best': 'Meilleur score :',
      'menu.locked': 'Termine la page précédente pour débloquer',
      'menu.credits': 'Défi « Le pingouin prend la page ! » proposé par KPS (Kernel Panic Systems) · ESIEA Paris',
      'menu.secret': 'Secret ! Toutes les pages sont débloquées.',
      'menu.lines': [
        "Salut ! Moi c'est Pingu, la mascotte de KPS.",
        'Cette page ? Elle est à moi maintenant.',
        "Tu savais qu'un <code>&lt;button&gt;</code> peut servir de trampoline ?",
        'Je nage dans les <code>&lt;textarea&gt;</code>. Si si.',
        'Encore un clic et je te montre un secret…',
      ],
      'sound.on': 'Son : activé', 'sound.off': 'Son : coupé',

      /* comment jouer */
      'howto.title': 'Comment jouer',
      'howto.controls': 'Contrôles',
      'howto.k1': '<kbd>←</kbd> <kbd>→</kbd> (ou <kbd>Q</kbd>/<kbd>A</kbd> <kbd>D</kbd>) : se déplacer',
      'howto.k2': '<kbd>Espace</kbd> (ou <kbd>↑</kbd>/<kbd>Z</kbd>/<kbd>W</kbd>) : sauter, nager',
      'howto.k3': '<kbd>↑</kbd> <kbd>↓</kbd> : grimper aux listes <code>&lt;ul&gt;</code>',
      'howto.k4': '<kbd>↓</kbd> : traverser une plateforme fine',
      'howto.k5': '<kbd>Échap</kbd> / <kbd>P</kbd> : pause · <kbd>M</kbd> : son · <kbd>I</kbd> : inspecteur',
      'howto.k6': "Sur mobile : boutons tactiles à l'écran",
      'howto.goal': 'Objectif',
      'howto.goalText': 'Traverse les 4 pages et touche le lien <a class="fake-link">Page suivante →</a>. Ramasse les poissons, écrase les <code>bug</code>s en leur sautant dessus et évite les stalactites.',
      'howto.elements': 'Les éléments HTML du monde',
      'howto.e1': 'Banquise solide (plateformes)',
      'howto.e2': 'Plateformes fines (on passe dessous)',
      'howto.e3': "Paragraphes fragiles qui s'effritent",
      'howto.e4': 'Interrupteurs, portes, ressorts, ponts « Afficher plus »',
      'howto.e5': 'Portails de téléportation',
      'howto.e6': 'Échelles… et stalactites',
      'howto.e7': 'Zone spéciale : réunis P-I-N-G-U pour la valider',
      'howto.e8': 'Eau glacée : Pingu nage !',
      'howto.e9': 'Poissons, lettres, cœurs à collecter',
      'howto.e10': 'Points de sauvegarde',
      'howto.e11': 'Secrets cachés…',
      'howto.e12': 'Les bugs ennemis',
      'howto.e13': 'La sortie vers la page suivante',
      'howto.tip': 'Astuce : appuie sur <kbd>I</kbd> en jeu pour activer le <strong>mode inspecteur</strong> et voir la balise de chaque élément du monde.',
      'howto.ok': 'Compris !',

      /* pause */
      'pause.title': 'Pause',
      'pause.text': "La page est figée. Pingu t'attend.",
      'pause.resume': 'Reprendre',
      'pause.restart': 'Recommencer la page',
      'pause.howto': 'Comment jouer',
      'pause.quit': 'Menu principal',

      /* game over */
      'go.code': 'Erreur 418',
      'go.title': 'Game Over',
      'go.text': 'Pingu a glissé hors de la page…',
      'go.score': 'Score',
      'go.reached': 'Page atteinte',
      'go.continue': 'Réessayer cette page',
      'go.retry': 'Recommencer du début',
      'go.menu': 'Menu principal',

      /* victoire */
      'v.title': 'Page restaurée !',
      'v.text': 'Pingu a traversé tout le HTML. KPS est fier de lui.',
      'v.score': 'Score final', 'v.fish': 'Poissons', 'v.secrets': 'Secrets', 'v.time': 'Temps total', 'v.best': 'Meilleur score',
      'v.replay': 'Rejouer', 'v.menu': 'Menu principal',

      /* transition */
      'tr.kicker': 'Page {n} / {total}',
      'tr.loading': 'Chargement du DOM…',

      /* niveaux */
      'lvl1.title': 'Bienvenue sur la page', 'lvl1.sub': 'index.html : les bases du HTML',
      'lvl2.title': "Formulaire d'inscription", 'lvl2.sub': 'formulaire.html : un mot de passe glacé',
      'lvl3.title': 'La grande liste', 'lvl3.sub': 'liste.html : on grimpe dans les <ul>',
      'lvl4.title': 'Erreur 404 : la page se casse !', 'lvl4.sub': '404.html : fuis la sélection « Ctrl+A → Suppr »',

      /* textes du monde (éléments HTML des niveaux) */
      'w.nav.home': 'Accueil', 'w.nav.blog': 'Blog', 'w.nav.contact': 'Contact',
      'w.l1.tagline': "Une page tout à fait normale… pour l'instant.",
      'w.l1.sign1': '<b>← →</b> pour marcher<br><b>Espace</b> pour sauter<br><small>Ramasse les &lt;span&gt; poissons !</small>',
      'w.l1.h1': 'Bienvenue&nbsp;!',
      'w.l1.sign2': 'Saute <b>sur</b> les &lt;code&gt;bug&lt;/code&gt; pour les corriger !',
      'w.l1.sign3': 'Ce &lt;button&gt; cache du contenu… monte dessus&nbsp;!',
      'w.grow': 'Afficher plus',
      'w.grow.done': 'Afficher plus ……… voilà un pont !',
      'w.save': 'Sauvegarder',
      'w.l1.p': 'Lorem ipsum glacé.',
      'w.l1.secret': 'Spoiler&nbsp;?',
      'w.switch': 'Ouvrir',
      'w.switch.ok': 'OK ✓',
      'w.next': 'Page suivante →',
      'w.l2.brand': 'Inscription',
      'w.l2.step': 'Étape 1 : trouver le mot de passe',
      'w.l2.required': 'Champs obligatoires : P · I · N · G · U',
      'w.l2.sign1': 'Le mot de passe est éparpillé en &lt;span&gt;.<br>Réunis <b>P I N G U</b> pour valider le &lt;form&gt; !',
      'w.water': 'Eau glacée',
      'w.l2.sign2': '&lt;textarea&gt; = eau glacée.<br>Espace pour nager !',
      'w.portalA': 'portail A', 'w.portalB': 'portail B',
      'w.portalA.aria': 'Portail A', 'w.portalB.aria': 'Portail B',
      'w.send': 'Envoyer',
      'w.l2.sign3': 'Un bouton « Envoyer »… ça propulse !',
      'w.l2.required.p': 'champ requis',
      'w.l2.secret': 'Mot de passe oublié&nbsp;?',
      'w.l2.pass': 'Mot de passe :',
      'w.l3.sign': 'Les &lt;ul&gt; sont des échelles :<br><b>↑ ↓</b> pour grimper.<br><small>Les &lt;p&gt; s\'effritent vite…</small>',
      'w.l3.fragile': 'Texte fragile', 'w.l3.veryFragile': 'Très fragile',
      'w.l3.item1': 'item 1', 'w.l3.item2': 'item 2', 'w.l3.item3': 'item 3',
      'w.l3.secret': 'Voir +',
      'w.l4.chaser': 'Ctrl+A → Suppr',
      'w.l4.sign': "Quelqu'un supprime la page !<br><b>Cours</b> vers la droite !",
      'w.l4.exit': 'sudo restore&nbsp;page',

      /* bulles de Pingu */
      'say.solid': 'Un <code>&lt;{tag}&gt;</code> : solide comme la banquise !',
      'say.platform': 'Un <code>&lt;{tag}&gt;</code> : parfait pour se percher !',
      'say.crumble': "Ce <code>&lt;p&gt;</code> s'effrite ! Vite !",
      'say.switch': 'Clic ! Ce <code>&lt;button&gt;</code> a ouvert la porte !',
      'say.bounce': 'Envoyé ! Ce <code>&lt;button&gt;</code> est un ressort !',
      'say.grow': '« Afficher plus »… ça affiche un pont !',
      'say.water': "Un <code>&lt;textarea&gt;</code> d'eau glacée ! Espace pour nager.",
      'say.portal': 'Un <code>&lt;input&gt;</code> portail ! Wooosh !',
      'say.ladder': 'Une <code>&lt;ul&gt;</code> : chaque <code>&lt;li&gt;</code> est un barreau ! ↑',
      'say.checkpoint': 'Case cochée = progression sauvegardée !',
      'say.secret': 'Un <code>&lt;details&gt;</code> caché ! Trop bien.',
      'say.door': 'Une porte verrouillée… il doit y avoir un interrupteur.',
      'say.mover': 'Une <code>&lt;div&gt;</code> qui bouge ! Accroche-toi.',
      'say.formRefuses': 'Le <code>&lt;form&gt;</code> refuse : il manque <b>{missing}</b>',
      'say.zoneMissing': 'Zone <code>&lt;form&gt;</code> : il me manque <b>{missing}</b>',
      'say.letter': 'Lettre <b>{letter}</b> ! Mot de passe : <code>{word}</code>',
      'say.stomp': 'Bug corrigé ! <code>git commit -m "fix"</code>',
      'say.hurt': ['Aïe !', 'Ouille !', 'Hé ho !'],
      'say.mouse': "Hé ! C'est <b>moi</b> qui dois toucher ce <code>&lt;{tag}&gt;</code> !",

      /* notifications */
      'toast.life': 'Un <code>&lt;span&gt;</code> cœur : +1 vie !',
      'toast.secret': 'Secret trouvé : un <code>&lt;details&gt;</code> caché ! +250',
      'toast.levelDone': 'Page terminée en {time} ! Bonus temps : +{bonus}',
      'toast.chaser': 'La sélection <code>Ctrl+A</code> arrive… COURS !',
      'toast.fell': 'Pingu est tombé hors de la page !',
      'toast.deleted': 'Sélectionné et supprimé !',
      'toast.formOk': 'Mot de passe <code>{word}</code> complet : le <code>&lt;form&gt;</code> est validé !',
      'toast.inspectOn': 'Mode inspecteur : chaque bloc du monde est un vrai élément HTML.',
      'toast.inspectOff': 'Mode inspecteur désactivé.',
      'toast.discoOn': 'Code secret : <b>Pingu Disco</b> activé !',
      'toast.discoOff': 'Mode disco désactivé.',
      'pop.life': '+1 vie',
      'pop.saved': 'Sauvegardé ✓',
    },

    /* English : voir js/i18n-en.js (chargé après i18n-game.js) */
    en: {},

    /* ============================== العربية ============================== */
    ar: {
      'meta.description': 'Pingu: HTML Adventure — ليلة المعلوميات 2026، تحدي «البطريق يستولي على الصفحة!» (KPS). لعبة تصبح فيها عناصر HTML في الصفحة هي العالم نفسه.',
      'lang.label': 'اللغة',
      'lang.fr': 'Français',
      'lang.ar': 'العربية',
      'lang.changed': 'اللغة: <b>العربية</b>',

      'aria.game': 'منطقة اللعب',
      'aria.menu': 'القائمة الرئيسية',
      'aria.pause': 'إيقاف مؤقت',
      'aria.gameover': 'انتهت اللعبة',
      'aria.victory': 'الفوز',

      'hud.score': 'النقاط', 'hud.lives': 'الأرواح', 'hud.fish': 'الأسماك', 'hud.level': 'المرحلة', 'hud.time': 'الوقت',
      'hud.progress': 'التقدم في الصفحة',
      'hud.inspect.title': 'وضع المفتش (I)', 'hud.inspect.aria': 'وضع المفتش',
      'hud.sound.title': 'الصوت (M)', 'hud.sound.aria': 'تشغيل الصوت أو كتمه',
      'hud.pause.title': 'إيقاف مؤقت (Esc)', 'hud.pause.aria': 'إيقاف مؤقت',

      'touch.left': 'يسار', 'touch.right': 'يمين', 'touch.up': 'صعود', 'touch.down': 'نزول',
      'touch.jump': 'قفز', 'touch.jumpLabel': 'قفز',
      'rotate': 'أدر هاتفك أفقيًا لراحة أكبر ↻',

      'menu.pinguTitle': 'انقر عليّ!',
      'menu.kicker': 'ليلة المعلوميات 2026 · تحدي KPS',
      'menu.pitch': 'اجتاح بطريقٌ هذه الصفحة للتو! كل عنصر <code>&lt;div&gt;</code> و<code>&lt;button&gt;</code> و<code>&lt;input&gt;</code> و<code>&lt;ul&gt;</code> يصبح جزءًا من العالم. اقفز واسبح وتسلّق… وأوصل بينغو إلى أسفل الصفحة!',
      'menu.play': '▶ العب',
      'menu.howto': 'طريقة اللعب',
      'menu.levels': 'الصفحات المفتوحة:',
      'menu.best': 'أفضل نتيجة:',
      'menu.locked': 'أكمل الصفحة السابقة لفتح هذه الصفحة',
      'menu.credits': 'تحدي «البطريق يستولي على الصفحة!» من تقديم KPS (Kernel Panic Systems) · ESIEA باريس',
      'menu.secret': 'سرّ! تم فتح جميع الصفحات.',
      'menu.lines': [
        'مرحبًا! أنا بينغو، تميمة KPS.',
        'هذه الصفحة؟ أصبحت ملكي الآن.',
        'هل تعلم أن <code>&lt;button&gt;</code> يمكن أن يصبح ترامبولين؟',
        'أنا أسبح داخل <code>&lt;textarea&gt;</code>. نعم حقًا!',
        'نقرة أخرى وسأريك سرًّا…',
      ],
      'sound.on': 'الصوت: مُفعَّل', 'sound.off': 'الصوت: مكتوم',

      'howto.title': 'طريقة اللعب',
      'howto.controls': 'التحكم',
      'howto.k1': 'التحرك: <kbd>←</kbd> <kbd>→</kbd> أو <kbd>Q</kbd>/<kbd>A</kbd> و<kbd>D</kbd>',
      'howto.k2': 'القفز والسباحة: <kbd>Space</kbd> أو <kbd>↑</kbd> أو <kbd>Z</kbd> أو <kbd>W</kbd>',
      'howto.k3': 'تسلّق قوائم <code>&lt;ul&gt;</code>: <kbd>↑</kbd> <kbd>↓</kbd>',
      'howto.k4': 'النزول عبر منصة رفيعة: <kbd>↓</kbd>',
      'howto.k5': 'إيقاف مؤقت: <kbd>Esc</kbd> أو <kbd>P</kbd> · الصوت: <kbd>M</kbd> · المفتش: <kbd>I</kbd>',
      'howto.k6': 'على الهاتف: أزرار لمس تظهر على الشاشة',
      'howto.goal': 'الهدف',
      'howto.goalText': 'اعبر الصفحات الأربع والمس رابط <a class="fake-link">الصفحة التالية ←</a>. اجمع الأسماك، واسحق الـ<code>bug</code> بالقفز فوقها، وتجنّب الجليد المدبّب.',
      'howto.elements': 'عناصر HTML في العالم',
      'howto.e1': 'جليد صلب (منصات)',
      'howto.e2': 'منصات رفيعة (يمكن المرور من تحتها)',
      'howto.e3': 'فقرات هشّة تتفتّت',
      'howto.e4': 'مفاتيح، أبواب، نوابض، وجسور «عرض المزيد»',
      'howto.e5': 'بوابات انتقال',
      'howto.e6': 'سلالم… وجليد مدبّب',
      'howto.e7': 'منطقة خاصة: اجمع P-I-N-G-U لتفعيلها',
      'howto.e8': 'ماء مثلّج: بينغو يسبح!',
      'howto.e9': 'أسماك وحروف وقلوب للجمع',
      'howto.e10': 'نقاط الحفظ',
      'howto.e11': 'أسرار مخفية…',
      'howto.e12': 'الأعداء: الـbugs',
      'howto.e13': 'المخرج إلى الصفحة التالية',
      'howto.tip': 'نصيحة: اضغط <kbd>I</kbd> أثناء اللعب لتفعيل <strong>وضع المفتش</strong> ورؤية وسم كل عنصر في العالم.',
      'howto.ok': 'فهمت!',

      'pause.title': 'إيقاف مؤقت',
      'pause.text': 'الصفحة متجمّدة. بينغو في انتظارك.',
      'pause.resume': 'متابعة',
      'pause.restart': 'إعادة الصفحة',
      'pause.howto': 'طريقة اللعب',
      'pause.quit': 'القائمة الرئيسية',

      'go.code': 'خطأ 418',
      'go.title': 'انتهت اللعبة',
      'go.text': 'انزلق بينغو خارج الصفحة…',
      'go.score': 'النقاط',
      'go.reached': 'الصفحة التي وصلتها',
      'go.continue': 'أعد محاولة هذه الصفحة',
      'go.retry': 'ابدأ من جديد',
      'go.menu': 'القائمة الرئيسية',

      'v.title': 'تمت استعادة الصفحة!',
      'v.text': 'عبر بينغو كل الـHTML. فريق KPS فخور به.',
      'v.score': 'النتيجة النهائية', 'v.fish': 'الأسماك', 'v.secrets': 'الأسرار', 'v.time': 'الوقت الإجمالي', 'v.best': 'أفضل نتيجة',
      'v.replay': 'العب مجددًا', 'v.menu': 'القائمة الرئيسية',

      'tr.kicker': 'الصفحة {n} / {total}',
      'tr.loading': 'جارٍ تحميل الـDOM…',

      'lvl1.title': 'مرحبًا بك في الصفحة', 'lvl1.sub': 'أساسيات \u2066HTML\u2069 — \u2066index.html\u2069',
      'lvl2.title': 'استمارة التسجيل', 'lvl2.sub': 'كلمة مرور متجمّدة — \u2066formulaire.html\u2069',
      'lvl3.title': 'القائمة الكبيرة', 'lvl3.sub': 'نتسلّق قوائم \u2066<ul>\u2069 — \u2066liste.html\u2069',
      'lvl4.title': 'خطأ 404: الصفحة تنهار!', 'lvl4.sub': 'اهرب من التحديد «\u2066Ctrl+A\u2069 ثم حذف» — \u2066404.html\u2069',

      'w.nav.home': 'الرئيسية', 'w.nav.blog': 'المدونة', 'w.nav.contact': 'اتصل بنا',
      'w.l1.tagline': 'صفحة عادية تمامًا… حتى الآن.',
      'w.l1.sign1': '<b><bdi dir="ltr">← →</bdi></b> للمشي<br><b>Space</b> للقفز<br><small>اجمع أسماك <bdi dir="ltr">&lt;span&gt;</bdi>!</small>',
      'w.l1.h1': 'مرحبًا!',
      'w.l1.sign2': 'اقفز <b>فوق</b> الـ<bdi dir="ltr">&lt;code&gt;bug&lt;/code&gt;</bdi> لتصحيحها!',
      'w.l1.sign3': 'هذا الـ<bdi dir="ltr">&lt;button&gt;</bdi> يخفي محتوى… اصعد فوقه!',
      'w.grow': 'عرض المزيد',
      'w.grow.done': 'عرض المزيد ……… ها هو جسر!',
      'w.save': 'حفظ',
      'w.l1.p': 'نصّ تجريبي مثلّج.',
      'w.l1.secret': 'سرّ؟',
      'w.switch': 'افتح',
      'w.switch.ok': 'تم ✓',
      'w.next': 'الصفحة التالية ←',
      'w.l2.brand': 'التسجيل',
      'w.l2.step': 'الخطوة 1: اعثر على كلمة المرور',
      'w.l2.required': 'حقول إلزامية: P · I · N · G · U',
      'w.l2.sign1': 'كلمة المرور مبعثرة في عناصر <bdi dir="ltr">&lt;span&gt;</bdi>.<br>اجمع <b><bdi dir="ltr">P I N G U</bdi></b> لتأكيد الـ<bdi dir="ltr">&lt;form&gt;</bdi>!',
      'w.water': 'ماء مثلّج',
      'w.l2.sign2': 'الـ<bdi dir="ltr">&lt;textarea&gt;</bdi> = ماء مثلّج.<br><bdi dir="ltr">Space</bdi> للسباحة!',
      'w.portalA': 'بوابة A', 'w.portalB': 'بوابة B',
      'w.portalA.aria': 'بوابة A', 'w.portalB.aria': 'بوابة B',
      'w.send': 'إرسال',
      'w.l2.sign3': 'زر «إرسال»… إنه يقذفك عاليًا!',
      'w.l2.required.p': 'حقل مطلوب',
      'w.l2.secret': 'نسيت كلمة المرور؟',
      'w.l2.pass': 'كلمة المرور:',
      'w.l3.sign': 'قوائم <bdi dir="ltr">&lt;ul&gt;</bdi> هي سلالم:<br><b><bdi dir="ltr">↑ ↓</bdi></b> للتسلّق.<br><small>فقرات <bdi dir="ltr">&lt;p&gt;</bdi> تتفتّت بسرعة…</small>',
      'w.l3.fragile': 'نص هشّ', 'w.l3.veryFragile': 'هشّ جدًا',
      'w.l3.item1': 'عنصر 1', 'w.l3.item2': 'عنصر 2', 'w.l3.item3': 'عنصر 3',
      'w.l3.secret': 'المزيد +',
      'w.l4.chaser': 'Ctrl+A ← حذف',
      'w.l4.sign': 'شخص ما يحذف الصفحة!<br><b>اركض</b> نحو اليمين!',
      'w.l4.exit': 'sudo restore&nbsp;page',

      'say.solid': '<code>&lt;{tag}&gt;</code>: صلب كالجليد!',
      'say.platform': '<code>&lt;{tag}&gt;</code>: مثالي للوقوف عليه!',
      'say.crumble': 'هذا الـ<code>&lt;p&gt;</code> يتفتّت! أسرع!',
      'say.switch': 'نقرة! هذا الـ<code>&lt;button&gt;</code> فتح الباب!',
      'say.bounce': 'تم الإرسال! هذا الـ<code>&lt;button&gt;</code> نابض!',
      'say.grow': '«عرض المزيد»… لقد عرض جسرًا!',
      'say.water': '<code>&lt;textarea&gt;</code> من الماء المثلّج! Space للسباحة.',
      'say.portal': '<code>&lt;input&gt;</code> بوابة! ووووش!',
      'say.ladder': '<code>&lt;ul&gt;</code>: كل <code>&lt;li&gt;</code> درجة في السلّم! ↑',
      'say.checkpoint': 'خانة محدّدة = تقدّم محفوظ!',
      'say.secret': '<code>&lt;details&gt;</code> مخفي! رائع.',
      'say.door': 'باب مقفل… لا بد من وجود مفتاح في مكان ما.',
      'say.mover': '<code>&lt;div&gt;</code> يتحرك! تمسّك جيدًا.',
      'say.formRefuses': 'الـ<code>&lt;form&gt;</code> يرفض: ينقص <b>{missing}</b>',
      'say.zoneMissing': 'منطقة <code>&lt;form&gt;</code>: ينقصني <b>{missing}</b>',
      'say.letter': 'الحرف <b>{letter}</b>! كلمة المرور: <code>{word}</code>',
      'say.stomp': 'تم تصحيح الخطأ! <code>git commit -m "fix"</code>',
      'say.hurt': ['آه!', 'أوتش!', 'انتبه!'],
      'say.mouse': 'مهلًا! أنا <b>من</b> يجب أن يلمس هذا الـ<code>&lt;{tag}&gt;</code>!',

      'toast.life': 'قلب <code>&lt;span&gt;</code>: +1 روح!',
      'toast.secret': 'وجدت سرًّا: <code>&lt;details&gt;</code> مخفي! +250',
      'toast.levelDone': 'أنهيت الصفحة في {time}! مكافأة الوقت: +{bonus}',
      'toast.chaser': 'التحديد <code>Ctrl+A</code> قادم… اركض!',
      'toast.fell': 'سقط بينغو خارج الصفحة!',
      'toast.deleted': 'تم تحديده وحذفه!',
      'toast.formOk': 'كلمة المرور <code>{word}</code> كاملة: تم تأكيد الـ<code>&lt;form&gt;</code>!',
      'toast.inspectOn': 'وضع المفتش: كل كتلة في العالم هي عنصر HTML حقيقي.',
      'toast.inspectOff': 'تم إيقاف وضع المفتش.',
      'toast.discoOn': 'رمز سري: تم تفعيل <b>بينغو ديسكو</b>!',
      'toast.discoOff': 'تم إيقاف وضع الديسكو.',
      'pop.life': '+1 روح',
      'pop.saved': 'تم الحفظ ✓',
    },
  };

  /* ---------- détection de la langue ---------- */
  function detect() {
    try {   // ?lang=ar|fr (intégration dans la page du défi principal)
      if (LANGS.includes(PG.host && PG.host.lang)) return PG.host.lang;   // langue du site hôte
      const q = new URLSearchParams(location.search).get('lang');
      if (LANGS.includes(q)) return q;
    } catch (e) { /* ignore */ }
    try {
      const saved = localStorage.getItem(STORE);
      if (LANGS.includes(saved)) return saved;
    } catch (e) { /* stockage indisponible */ }
    const list = (navigator.languages && navigator.languages.length) ? navigator.languages : [navigator.language || ''];
    for (const l of list) {
      const base = String(l).toLowerCase().split('-')[0];
      if (LANGS.includes(base)) return base;
    }
    return 'fr';
  }

  const listeners = [];
  const i18n = {
    langs: LANGS,
    dict,
    lang: detect(),

    /** Traduit une clé ; {var} est remplacé par vars.var. Repli : français puis la clé. */
    t(key, vars) {
      let s = dict[i18n.lang][key];
      if (s === undefined) s = dict.fr[key];
      if (s === undefined) return key;
      if (vars && typeof s === 'string') s = s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
      return s;
    },
    /** Pour les listes (bulles aléatoires…). */
    list(key) { const v = i18n.t(key); return Array.isArray(v) ? v : [v]; },

    /** Applique les traductions à un sous-arbre (document, niveau cloné…). */
    apply(root) {
      root = root || PG.host.root;
      root.querySelectorAll('[data-i18n]').forEach((el) => {
        const v = i18n.t(el.dataset.i18n);
        if (el.innerHTML !== v) el.innerHTML = v;
      });
      root.querySelectorAll('[data-i18n-attr]').forEach((el) => {
        el.dataset.i18nAttr.split(';').forEach((pair) => {
          const [attr, key] = pair.split(':').map((s) => s.trim());
          if (!attr || !key) return;
          const v = i18n.t(key);
          el.setAttribute(attr, v);
          if (attr === 'value') el.value = v;
        });
      });
    },

    /** Met à jour <html lang/dir>, les métadonnées et l'état des sélecteurs de langue. */
    applyDocument() {
      const html = PG.host.html;
      html.lang = i18n.lang;
      html.dir = i18n.lang === 'ar' ? 'rtl' : 'ltr';
      const meta = PG.host.embedded ? null : document.querySelector('meta[name="description"]');
      if (meta) meta.content = i18n.t('meta.description');
      PG.host.root.querySelectorAll('[data-lang]').forEach((b) => {
        const on = b.dataset.lang === i18n.lang;
        b.classList.toggle('active', on);
        b.setAttribute('aria-pressed', on);
      });
    },

    /** Change de langue instantanément (sans rechargement). */
    set(lang) {
      if (!LANGS.includes(lang)) return;
      const changed = lang !== i18n.lang;
      i18n.lang = lang;
      try { localStorage.setItem(STORE, lang); } catch (e) { /* ignore */ }
      i18n.applyDocument();
      i18n.apply();
      if (changed) listeners.forEach((fn) => fn(lang));
    },

    onChange(fn) { listeners.push(fn); },
  };

  PG.i18n = i18n;
  PG.t = i18n.t;

  // Applique immédiatement la langue au document statique
  i18n.applyDocument();
  i18n.apply();
})();
