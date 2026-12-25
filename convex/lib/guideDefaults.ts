/**
 * Default rule tables of the 10 guides. Seeded once and editable in Admin → Guides (texts, answers,
 * weights, ranges). The figures are common buying rules (litres per person, BTU per m², screen size
 * by viewing distance), written as guidance, never as a promise about a product.
 */
import type { Criterion, Guide, GuideAnswer, GuideQuestion, L10n } from "./guide";

const t = (fr: string, ar: string): L10n => ({ fr, ar });
const a = (id: string, label: L10n, phrase?: L10n, extra: Partial<GuideAnswer> = {}): GuideAnswer => ({ id, label, ...(phrase ? { phrase } : {}), ...extra });
const q = (id: string, title: L10n, answers: GuideAnswer[], help?: L10n): GuideQuestion => ({ id, role: "criteria", title, ...(help ? { help } : {}), enabled: true, answers });

const HOUSEHOLD = q(
  "foyer",
  t("Vous êtes combien à la maison ?", "كم عدد أفراد البيت؟"),
  [
    a("1-2", t("1 ou 2 personnes", "شخص أو شخصان"), t("1 ou 2 personnes", "شخص أو شخصين")),
    a("3-4", t("3 ou 4 personnes", "3 أو 4 أشخاص"), t("3 ou 4 personnes", "3 أو 4 أشخاص")),
    a("5+", t("5 personnes ou plus", "5 أشخاص أو أكثر"), t("une famille de 5 personnes ou plus", "عائلة من 5 أشخاص أو أكثر")),
  ],
);

const KITCHEN = q(
  "cuisine",
  t("Votre cuisine est plutôt…", "مطبخك…"),
  [
    a("petite", t("Petite", "صغير"), t("une petite cuisine", "مطبخ صغير")),
    a("moyenne", t("Moyenne", "متوسط"), t("une cuisine moyenne", "مطبخ متوسط")),
    a("grande", t("Grande", "كبير"), t("une grande cuisine", "مطبخ كبير")),
  ],
);

const PRIORITY: GuideQuestion = {
  id: "priorite",
  role: "priority",
  title: t("Qu'est-ce qui compte le plus pour vous ?", "ما الأهم بالنسبة لك؟"),
  enabled: true,
  answers: [
    a("prix", t("Payer le moins possible", "أقل ثمن ممكن"), undefined, { boost: { price: 4 } }),
    a("capacite", t("Avoir assez de place", "سعة كافية"), undefined, { boost: { capacity: 2.5 } }),
    a("energie", t("Consommer moins", "استهلاك أقل"), undefined, { boost: { energy: 3 } }),
    a("facilite", t("Qu'il soit simple à utiliser", "سهولة الاستعمال"), undefined, { boost: { ease: 3 } }),
  ],
};

const BUDGET = (amounts: number[]): GuideQuestion => ({
  id: "budget",
  role: "budget",
  title: t("Un budget maximum ?", "هل لديك ميزانية قصوى؟"),
  help: t("Vous pouvez passer cette question.", "يمكنك تخطي هذا السؤال."),
  enabled: true,
  optional: true,
  answers: [
    ...amounts.map((n) => a(`max-${n}`, t(`Jusqu'à ${n.toLocaleString("fr-FR").replace(/\s/g, "\u00a0")} DH`, `حتى ${n} درهم`), undefined, { maxPrice: n })),
    a("libre", t("Pas de limite", "بدون حد")),
  ],
});

const TEXTS = {
  cheapest: t("{price} : le prix le plus bas parmi les appareils qui vous conviennent", "{price}: أقل ثمن بين الأجهزة التي تناسبك"),
  budget: t("{price} : dans votre budget ({budget} maximum)", "{price}: ضمن ميزانيتك (حتى {budget})"),
};

const ENERGY = (weight = 2): Criterion => ({
  id: "energie",
  enabled: true,
  label: t("Classe énergétique", "فئة الطاقة"),
  group: "energy",
  kind: "energy",
  spec: "energyClass",
  weight,
  reason: t("Classe énergétique {value}", "فئة الطاقة {value}"),
  advice: t("Plus il y a de « + » après le A, moins l'appareil consomme à l'usage. La classe n'est montrée que si elle est écrite sur la fiche.", "كلما زادت علامات « + » بعد A، قل استهلاك الجهاز. لا نعرض الفئة إلا إذا كانت مكتوبة في البطاقة."),
});

const INVERTER = (weight = 1, wants: Record<string, string[]> = { "*": ["true"] }, question?: string, when?: Criterion["when"]): Criterion => ({
  id: "inverter",
  enabled: true,
  label: t("Technologie Inverter", "تقنية إنفرتر"),
  group: "energy",
  kind: "match",
  spec: "inverter",
  ...(question ? { question } : {}),
  ...(when ? { when } : {}),
  weight,
  wants,
  reason: question ? t("Inverter, indiqué sur la fiche : utile pour {answer}", "إنفرتر، مذكور في البطاقة: مفيد لـ {answer}") : t("Inverter, indiqué sur la fiche", "إنفرتر، مذكور في البطاقة"),
  advice: t("Un moteur ou compresseur Inverter ajuste sa vitesse au lieu de s'arrêter et repartir : c'est surtout utile quand l'appareil tourne longtemps.", "محرك أو ضاغط إنفرتر يعدل سرعته بدل التوقف والانطلاق: مفيد خاصة عندما يشتغل الجهاز لمدة طويلة."),
});

const base = (g: Omit<Guide, "enabled" | "texts"> & { texts?: Guide["texts"] }): Guide => ({ enabled: true, texts: TEXTS, ...g });

export const DEFAULT_GUIDES: Guide[] = [
  base({
    key: "refrigerateur",
    position: 0,
    icon: "refrigerator",
    categorySlugs: ["refrigerateurs"],
    name: t("Réfrigérateur", "ثلاجة"),
    article: t("un réfrigérateur", "ثلاجة"),
    slug: "quel-refrigerateur-choisir",
    title: t("Quel réfrigérateur choisir ?", "أي ثلاجة تختار؟"),
    intro: t(
      "Le bon réfrigérateur dépend surtout du nombre de personnes et de vos courses. Comptez large : un frigo trop petit se remplit vite, un trop grand prend de la place dans la cuisine.",
      "الثلاجة المناسبة تعتمد أساساً على عدد الأشخاص وطريقة التسوق. خذ سعة مريحة: الثلاجة الصغيرة تمتلئ بسرعة، والكبيرة جداً تأخذ مكاناً في المطبخ.",
    ),
    questions: [
      HOUSEHOLD,
      KITCHEN,
      q("courses", t("Vous faites les courses…", "تتسوق…"), [
        a("quotidien", t("Au jour le jour", "يومياً"), t("des courses au jour le jour", "التسوق اليومي")),
        a("semaine", t("Une fois par semaine", "مرة في الأسبوع"), t("les courses de la semaine", "مشتريات الأسبوع")),
        a("stock", t("En grande quantité", "بكميات كبيرة"), t("de grosses courses", "المشتريات الكبيرة")),
      ]),
      PRIORITY,
      BUDGET([2000, 3000, 5000]),
    ],
    criteria: [
      {
        id: "capacite-foyer", enabled: true, label: t("Capacité selon le foyer", "السعة حسب عدد الأفراد"), group: "capacity", kind: "range", spec: "capacityL", question: "foyer", weight: 5,
        ranges: { "1-2": { min: 90, max: 250 }, "3-4": { min: 250, max: 400 }, "5+": { min: 400 } },
        reason: t("{value} : assez grand pour {answer}", "{value}: سعة كافية لـ {answer}"),
        seoQuestion: t("Quelle capacité de réfrigérateur pour {answer} ?", "ما سعة الثلاجة المناسبة لـ {answer}؟"),
        advice: t("Comptez à peu près 100 litres par personne, un peu plus si vous cuisinez beaucoup à la maison.", "احسب تقريباً 100 لتر لكل شخص، وأكثر قليلاً إذا كنت تطبخ كثيراً في البيت."),
      },
      {
        id: "format-cuisine", enabled: true, label: t("Format selon la cuisine", "الحجم حسب المطبخ"), group: "fit", kind: "range", spec: "capacityL", question: "cuisine", weight: 2,
        ranges: { petite: { max: 250 }, moyenne: { max: 400 } },
        reason: t("{value} : un format qui va dans {answer}", "{value}: حجم يناسب {answer}"),
        seoQuestion: t("Quel réfrigérateur pour {answer} ?", "أي ثلاجة لـ {answer}؟"),
        advice: t("Plus la capacité est grande, plus l'appareil est haut ou large. Mesurez la place (hauteur, largeur, ouverture de la porte) avant de commander.", "كلما كبرت السعة كبر طول الجهاز أو عرضه. قس المكان (الطول والعرض وفتح الباب) قبل الطلب."),
      },
      {
        id: "capacite-courses", enabled: true, label: t("Capacité selon les courses", "السعة حسب التسوق"), group: "capacity", kind: "range", spec: "capacityL", question: "courses", weight: 2,
        ranges: { semaine: { min: 200 }, stock: { min: 320 } },
        reason: t("{value} : de la place pour {answer}", "{value}: مكان كافٍ لـ {answer}"),
        seoQuestion: t("Quelle capacité pour {answer} ?", "ما السعة المناسبة لـ {answer}؟"),
        advice: t("Si vous faites de grosses courses, prenez de la marge en litres.", "إذا كنت تتسوق بكميات كبيرة، خذ سعة أكبر."),
      },
      ENERGY(2),
      INVERTER(1),
    ],
  }),

  base({
    key: "machine-a-laver",
    position: 1,
    icon: "washing-machine",
    categorySlugs: ["machines-a-laver"],
    name: t("Machine à laver", "آلة غسيل"),
    article: t("une machine à laver", "آلة غسيل"),
    slug: "quelle-machine-a-laver-choisir",
    title: t("Quelle machine à laver choisir ?", "أي آلة غسيل تختار؟"),
    intro: t(
      "Les kilos d'une machine à laver, c'est le poids de linge sec qu'elle lave en une fois. Plus la famille est grande, plus il faut de kilos, sinon on enchaîne les lessives.",
      "الكيلوغرامات في آلة الغسيل هي وزن الملابس الجافة التي تغسلها في مرة واحدة. كلما كبرت العائلة احتجت كيلوغرامات أكثر، وإلا ستكثر عدد الغسلات.",
    ),
    questions: [
      HOUSEHOLD,
      q("frequence", t("Vous lavez du linge…", "تغسل الملابس…"), [
        a("rare", t("1 ou 2 fois par semaine", "مرة أو مرتين في الأسبوع")),
        a("souvent", t("3 à 5 fois par semaine", "3 إلى 5 مرات في الأسبوع"), t("des lessives fréquentes", "الغسيل المتكرر")),
        a("quotidien", t("Tous les jours", "كل يوم"), t("une lessive par jour", "الغسيل اليومي")),
      ]),
      PRIORITY,
      BUDGET([1500, 2500, 4000]),
    ],
    criteria: [
      {
        id: "charge-foyer", enabled: true, label: t("Charge selon le foyer", "الحمولة حسب عدد الأفراد"), group: "capacity", kind: "range", spec: "loadKg", question: "foyer", weight: 5,
        ranges: { "1-2": { min: 5, max: 8 }, "3-4": { min: 7, max: 10 }, "5+": { min: 10 } },
        reason: t("{value} par lavage : adapté à {answer}", "{value} في الغسلة: مناسبة لـ {answer}"),
        seoQuestion: t("Combien de kilos de machine à laver pour {answer} ?", "كم كيلوغرام لآلة الغسيل لـ {answer}؟"),
        advice: t("Repère simple : environ 2 kg par personne, avec un minimum de 5 kg.", "قاعدة بسيطة: حوالي 2 كلغ لكل شخص، بحد أدنى 5 كلغ."),
      },
      {
        id: "charge-frequence", enabled: true, label: t("Charge selon la fréquence", "الحمولة حسب عدد الغسلات"), group: "capacity", kind: "range", spec: "loadKg", question: "frequence", weight: 2,
        ranges: { souvent: { min: 7 }, quotidien: { min: 9 } },
        reason: t("{value} : moins de cycles pour {answer}", "{value}: غسلات أقل لـ {answer}"),
        seoQuestion: t("Quelle capacité pour {answer} ?", "ما الحمولة المناسبة لـ {answer}؟"),
        advice: t("Une machine plus grande lave le même linge en moins de cycles.", "الآلة الأكبر تغسل نفس الملابس في غسلات أقل."),
      },
      {
        id: "automatique", enabled: true, label: t("Automatique", "أوتوماتيكية"), group: "ease", kind: "match", spec: "automatic", weight: 2, wants: { "*": ["true"] },
        reason: t("{value} : lavage, rinçage et essorage dans le même cycle", "{value}: الغسل والشطف والعصر في دورة واحدة"),
        advice: t("Une semi-automatique (double bac) coûte moins cher, mais il faut passer le linge d'un bac à l'autre. Une automatique fait tout le cycle seule.", "النصف أوتوماتيكية (حوضان) أرخص، لكن يجب نقل الملابس من حوض لآخر. الأوتوماتيكية تقوم بالدورة كاملة وحدها."),
      },
      ENERGY(2),
      INVERTER(1),
    ],
  }),

  base({
    key: "cuisson",
    position: 2,
    icon: "flame",
    categorySlugs: ["plaques-de-cuisson"],
    name: t("Plaque ou réchaud", "موقد أو بوطاجاز"),
    article: t("une plaque de cuisson", "موقد طبخ"),
    slug: "quelle-plaque-de-cuisson-choisir",
    title: t("Quelle plaque de cuisson choisir ?", "أي موقد طبخ تختار؟"),
    intro: t(
      "Pour une plaque ou un réchaud, deux questions suffisent : combien de casseroles en même temps (le nombre de feux) et quelle place sur le plan de travail (la largeur).",
      "لاختيار موقد أو بوطاجاز يكفي سؤالان: كم طنجرة في نفس الوقت (عدد الشعلات) وكم من المكان فوق سطح العمل (العرض).",
    ),
    questions: [
      HOUSEHOLD,
      KITCHEN,
      q("repas", t("Vous cuisinez…", "تطبخ…"), [
        a("peu", t("De temps en temps", "من حين لآخر")),
        a("quotidien", t("Tous les jours", "كل يوم"), t("cuisiner tous les jours", "الطبخ اليومي")),
        a("grands", t("Souvent pour beaucoup de monde", "غالباً لعدد كبير من الناس"), t("les grands repas", "الولائم والمناسبات")),
      ]),
      PRIORITY,
      BUDGET([600, 1200, 2000]),
    ],
    criteria: [
      {
        id: "feux-foyer", enabled: true, label: t("Feux selon le foyer", "الشعلات حسب عدد الأفراد"), group: "capacity", kind: "range", spec: "burners", question: "foyer", weight: 5,
        ranges: { "1-2": { min: 2, max: 4 }, "3-4": { min: 4, max: 5 }, "5+": { min: 4 } },
        reason: t("{value} : assez pour cuisiner pour {answer}", "{value}: كافية للطبخ لـ {answer}"),
        seoQuestion: t("Combien de feux pour {answer} ?", "كم شعلة لـ {answer}؟"),
        advice: t("2 feux suffisent pour une ou deux personnes ; à partir de 3 personnes, 4 feux évitent d'attendre qu'une casserole libère sa place.", "شعلتان تكفيان لشخص أو شخصين؛ ومن 3 أشخاص فما فوق، 4 شعلات تجنبك الانتظار."),
      },
      {
        id: "feux-repas", enabled: true, label: t("Feux selon les repas", "الشعلات حسب الطبخ"), group: "capacity", kind: "range", spec: "burners", question: "repas", weight: 2,
        ranges: { quotidien: { min: 3 }, grands: { min: 5 } },
        reason: t("{value} : pratique pour {answer}", "{value}: عملي لـ {answer}"),
        seoQuestion: t("Combien de feux pour {answer} ?", "كم شعلة لـ {answer}؟"),
        advice: t("Pour les grands repas, 5 feux permettent de faire plusieurs plats en même temps.", "للولائم، 5 شعلات تسمح بطبخ عدة أطباق في نفس الوقت."),
      },
      {
        id: "largeur", enabled: true, label: t("Largeur selon la cuisine", "العرض حسب المطبخ"), group: "fit", kind: "range", spec: "widthCm", question: "cuisine", weight: 2,
        ranges: { petite: { max: 60 }, moyenne: { max: 70 } },
        reason: t("{value} de large : se place dans {answer}", "عرض {value}: يناسب {answer}"),
        seoQuestion: t("Quelle largeur de plaque pour {answer} ?", "ما عرض الموقد المناسب لـ {answer}؟"),
        advice: t("Une plaque encastrable se choisit à la taille de la découpe du plan de travail : mesurez-la avant de commander.", "الموقد المدمج يختار حسب قياس الفتحة في سطح العمل: قسها قبل الطلب."),
      },
    ],
  }),

  base({
    key: "four",
    position: 3,
    icon: "cooking-pot",
    categorySlugs: ["fours"],
    name: t("Four", "فرن"),
    article: t("un four", "فرناً"),
    slug: "quel-four-choisir",
    title: t("Quel four électrique choisir ?", "أي فرن كهربائي تختار؟"),
    intro: t(
      "Le volume en litres dit ce que le four peut accueillir : un petit four réchauffe et gratine, un grand four cuit un poulet entier ou deux plaques de gâteaux.",
      "السعة باللتر تحدد ما يمكن أن يتسع له الفرن: الفرن الصغير يسخن ويحمر، والكبير يطهو دجاجة كاملة أو صينيتين من الحلوى.",
    ),
    questions: [
      HOUSEHOLD,
      q("usage", t("Vous voulez surtout…", "تريد أساساً…"), [
        a("rechauffer", t("Réchauffer et gratiner", "التسخين والتحمير")),
        a("regulier", t("Cuisiner plusieurs fois par semaine", "الطبخ عدة مرات في الأسبوع"), t("cuisiner souvent", "الطبخ المتكرر")),
        a("patisserie", t("Faire du pain et des gâteaux", "تحضير الخبز والحلويات"), t("le pain et les gâteaux", "الخبز والحلويات")),
      ]),
      PRIORITY,
      BUDGET([1000, 1500, 2500]),
    ],
    criteria: [
      {
        id: "volume-foyer", enabled: true, label: t("Volume selon le foyer", "السعة حسب عدد الأفراد"), group: "capacity", kind: "range", spec: "capacityL", question: "foyer", weight: 5,
        ranges: { "1-2": { min: 25, max: 45 }, "3-4": { min: 45, max: 65 }, "5+": { min: 60 } },
        reason: t("{value} : un volume adapté à {answer}", "{value}: سعة مناسبة لـ {answer}"),
        seoQuestion: t("Quelle taille de four pour {answer} ?", "ما حجم الفرن المناسب لـ {answer}؟"),
        advice: t("Autour de 45 litres pour un couple, 60 litres et plus pour une famille qui cuit de grands plats.", "حوالي 45 لتراً لزوجين، و60 لتراً فأكثر لعائلة تطبخ أطباقاً كبيرة."),
      },
      {
        id: "chaleur-tournante", enabled: true, label: t("Chaleur tournante", "الهواء الدوار"), group: "ease", kind: "match", spec: "fan", question: "usage", weight: 2,
        wants: { regulier: ["true"], patisserie: ["true"] },
        reason: t("{value} : utile pour {answer}", "{value}: مفيد لـ {answer}"),
        seoQuestion: t("Faut-il la chaleur tournante pour {answer} ?", "هل تحتاج الهواء الدوار لـ {answer}؟"),
        advice: t("Avec un ventilateur (chaleur tournante), la chaleur se répartit dans tout le four : pratique pour cuire sur plusieurs niveaux.", "مع المروحة (الهواء الدوار) تتوزع الحرارة في كل الفرن: عملي للطهي على عدة مستويات."),
      },
      {
        id: "puissance", enabled: true, label: t("Puissance", "القوة"), group: "capacity", kind: "range", spec: "powerW", question: "usage", weight: 1,
        ranges: { regulier: { min: 1500 }, patisserie: { min: 1500 } },
        reason: t("{value} : de la puissance pour {answer}", "{value}: قوة كافية لـ {answer}"),
        advice: t("Plus de watts, c'est un four qui chauffe plus vite.", "واط أكثر يعني فرناً يسخن أسرع."),
      },
    ],
  }),

  base({
    key: "micro-ondes",
    position: 4,
    icon: "microwave",
    categorySlugs: ["micro-ondes"],
    name: t("Micro-ondes", "ميكروويف"),
    article: t("un micro-ondes", "ميكروويف"),
    slug: "quel-micro-ondes-choisir",
    title: t("Quel micro-ondes choisir ?", "أي ميكروويف تختار؟"),
    intro: t(
      "Un micro-ondes se choisit à son volume (la taille de l'assiette ou du plat qui rentre) et à ses fonctions : simple pour réchauffer, avec grill pour gratiner.",
      "يختار الميكروويف حسب سعته (حجم الصحن الذي يدخل فيه) ووظائفه: بسيط للتسخين، أو مع شواية للتحمير.",
    ),
    questions: [
      HOUSEHOLD,
      q("usage", t("Vous voulez…", "تريد…"), [
        a("rechauffer", t("Réchauffer et décongeler", "التسخين وإذابة الثلج")),
        a("grill", t("Aussi gratiner et griller", "التحمير والشواء أيضاً"), t("gratiner et griller", "التحمير والشواء")),
      ]),
      PRIORITY,
      BUDGET([800, 1200, 2000]),
    ],
    criteria: [
      {
        id: "volume", enabled: true, label: t("Volume selon le foyer", "السعة حسب عدد الأفراد"), group: "capacity", kind: "range", spec: "capacityL", question: "foyer", weight: 5,
        ranges: { "1-2": { min: 17, max: 23 }, "3-4": { min: 20, max: 28 }, "5+": { min: 25 } },
        reason: t("{value} : la bonne taille pour {answer}", "{value}: الحجم المناسب لـ {answer}"),
        seoQuestion: t("Quel volume de micro-ondes pour {answer} ?", "ما سعة الميكروويف المناسبة لـ {answer}؟"),
        advice: t("20 litres suffisent pour une assiette ; au-delà de 25 litres, un grand plat familial rentre.", "20 لتراً تكفي لصحن؛ وابتداءً من 25 لتراً يدخل طبق عائلي كبير."),
      },
      {
        id: "grill", enabled: true, label: t("Fonction grill", "وظيفة الشواء"), group: "ease", kind: "match", spec: "grill", question: "usage", weight: 3,
        wants: { grill: ["true"] },
        reason: t("{value} : pour {answer}", "{value}: لـ {answer}"),
        seoQuestion: t("Quel micro-ondes pour {answer} ?", "أي ميكروويف لـ {answer}؟"),
        advice: t("La fonction grill dore le dessus des plats ; sans elle, le micro-ondes chauffe sans gratiner.", "وظيفة الشواء تحمر سطح الأطباق؛ بدونها يسخن الميكروويف فقط."),
      },
    ],
  }),

  base({
    key: "climatiseur-chauffage",
    position: 5,
    icon: "air-vent",
    categorySlugs: ["climatiseurs", "chauffages"],
    name: t("Climatiseur ou chauffage", "مكيف أو مدفأة"),
    article: t("un climatiseur ou un chauffage", "مكيفاً أو مدفأة"),
    slug: "quel-climatiseur-choisir",
    title: t("Quel climatiseur ou chauffage choisir pour votre pièce ?", "أي مكيف أو مدفأة تختار لغرفتك؟"),
    intro: t(
      "La puissance se choisit à la surface de la pièce : en BTU pour un climatiseur, en watts pour un chauffage. Trop faible, l'appareil n'arrive pas à la bonne température ; trop fort, il coûte plus cher pour rien.",
      "تختار القوة حسب مساحة الغرفة: بوحدة BTU للمكيف، وبالواط للمدفأة. إذا كانت ضعيفة لا يصل الجهاز للحرارة المطلوبة، وإذا كانت قوية جداً فثمنها أغلى بلا فائدة.",
    ),
    questions: [
      q("besoin", t("Vous voulez…", "تريد…"), [
        a("froid", t("Rafraîchir l'été", "التبريد في الصيف"), t("rafraîchir l'été", "التبريد في الصيف")),
        a("chaud", t("Chauffer l'hiver", "التدفئة في الشتاء"), t("chauffer l'hiver", "التدفئة في الشتاء")),
        a("deux", t("Les deux", "الاثنين معاً"), t("l'été comme l'hiver", "الصيف والشتاء")),
      ]),
      q(
        "piece",
        t("Quelle est la surface de la pièce ?", "ما مساحة الغرفة؟"),
        [
          a("p15", t("Jusqu'à 15 m²", "حتى 15 م²"), t("une pièce jusqu'à 15 m²", "غرفة حتى 15 م²")),
          a("p25", t("15 à 25 m²", "من 15 إلى 25 م²"), t("une pièce de 15 à 25 m²", "غرفة من 15 إلى 25 م²")),
          a("p35", t("25 à 35 m²", "من 25 إلى 35 م²"), t("une pièce de 25 à 35 m²", "غرفة من 25 إلى 35 م²")),
          a("p50", t("35 à 50 m²", "من 35 إلى 50 م²"), t("une pièce de 35 à 50 m²", "غرفة من 35 إلى 50 م²")),
          a("p50plus", t("Plus de 50 m²", "أكثر من 50 م²"), t("une pièce de plus de 50 m²", "غرفة أكبر من 50 م²")),
        ],
        t("Une chambre fait souvent 10 à 15 m², un salon 20 à 35 m².", "غرفة النوم غالباً من 10 إلى 15 م²، والصالون من 20 إلى 35 م²."),
      ),
      q("duree", t("Il va tourner…", "سيشتغل…"), [
        a("peu", t("Quelques heures par jour", "بضع ساعات في اليوم")),
        a("journee", t("Une grande partie de la journée", "جزءاً كبيراً من اليوم"), t("une utilisation toute la journée", "الاستعمال طول اليوم")),
      ]),
      PRIORITY,
      BUDGET([1000, 4000, 6000]),
    ],
    criteria: [
      {
        id: "besoin", enabled: true, label: t("Froid ou chaud", "تبريد أو تدفئة"), group: "fit", kind: "match", spec: "climate", question: "besoin", weight: 4, hard: true,
        wants: { froid: ["froid", "froid-chaud"], chaud: ["chaud", "froid-chaud"], deux: ["froid-chaud"] },
        reason: t("{value} : pour {answer}", "{value}: لـ {answer}"),
        seoQuestion: t("Quel appareil pour {answer} ?", "أي جهاز لـ {answer}؟"),
        advice: t("Un climatiseur réversible (froid et chaud) sert toute l'année. Nous ne le proposons pour chauffer que si sa fiche dit qu'il chauffe.", "المكيف المزدوج (تبريد وتدفئة) يستعمل طول السنة. لا نقترحه للتدفئة إلا إذا كانت بطاقته تذكر ذلك."),
      },
      {
        id: "btu-piece", enabled: true, label: t("Puissance de froid selon la pièce", "قوة التبريد حسب الغرفة"), group: "capacity", kind: "range", spec: "btu", question: "piece", weight: 5,
        when: { spec: "climate", in: ["froid", "froid-chaud"] },
        ranges: { p15: { min: 7000, max: 10000 }, p25: { min: 9000, max: 12000 }, p35: { min: 12000, max: 18000 }, p50: { min: 18000, max: 24000 }, p50plus: { min: 24000 } },
        reason: t("{value} : la puissance conseillée pour {answer}", "{value}: القوة المنصوح بها لـ {answer}"),
        seoQuestion: t("Combien de BTU pour {answer} ?", "كم BTU لـ {answer}؟"),
        advice: t("Repère courant : 9 000 BTU jusqu'à 20 m² environ, 12 000 BTU jusqu'à 30 m², 18 000 BTU jusqu'à 45 m². Prévoyez plus pour une pièce très ensoleillée ou sous le toit.", "قاعدة شائعة: 9000 BTU حتى 20 م² تقريباً، 12000 BTU حتى 30 م²، 18000 BTU حتى 45 م². خذ أكثر لغرفة مشمسة جداً أو تحت السطح."),
      },
      {
        id: "watts-piece", enabled: true, label: t("Puissance de chauffage selon la pièce", "قوة التدفئة حسب الغرفة"), group: "capacity", kind: "range", spec: "powerW", question: "piece", weight: 5,
        when: { spec: "climate", in: ["chaud"] },
        ranges: { p15: { min: 800, max: 2000 }, p25: { min: 1500, max: 2800 }, p35: { min: 2000 }, p50: { min: 2500 }, p50plus: { min: 3000 } },
        reason: t("{value} : de quoi chauffer {answer}", "{value}: قوة كافية لتدفئة {answer}"),
        seoQuestion: t("Quelle puissance de chauffage pour {answer} ?", "ما قوة المدفأة المناسبة لـ {answer}؟"),
        advice: t("Pour un chauffage d'appoint, comptez environ 100 watts par m².", "للمدفأة الإضافية احسب حوالي 100 واط لكل متر مربع."),
      },
      INVERTER(2, { journee: ["true"] }, "duree", { spec: "climate", in: ["froid", "froid-chaud"] }),
    ],
  }),

  base({
    key: "chauffe-eau",
    position: 6,
    icon: "shower-head",
    categorySlugs: ["chauffe-eau"],
    name: t("Chauffe-eau", "سخان ماء"),
    article: t("un chauffe-eau", "سخان ماء"),
    slug: "quel-chauffe-eau-choisir",
    title: t("Quel chauffe-eau choisir ?", "أي سخان ماء تختار؟"),
    intro: t(
      "Un chauffe-eau à gaz chauffe l'eau au moment où elle coule : il se choisit à son débit en litres par minute. Un chauffe-eau électrique garde l'eau chaude dans une cuve : il se choisit à sa capacité en litres.",
      "سخان الغاز يسخن الماء لحظة مروره: يختار حسب صبيبه باللتر في الدقيقة. السخان الكهربائي يحتفظ بالماء الساخن في خزان: يختار حسب سعته باللتر.",
    ),
    questions: [
      HOUSEHOLD,
      q("energie", t("Vous préférez…", "تفضل…"), [
        a("gaz", t("Au gaz (bouteille)", "بالغاز (قنينة)"), t("le gaz", "الغاز")),
        a("electrique", t("À l'électricité", "بالكهرباء"), t("l'électricité", "الكهرباء")),
        a("egal", t("Peu importe", "لا يهم")),
      ]),
      PRIORITY,
      BUDGET([1200, 1500, 2500]),
    ],
    criteria: [
      {
        id: "energie-type", enabled: true, label: t("Gaz ou électrique", "غاز أو كهرباء"), group: "fit", kind: "match", spec: "fuel", question: "energie", weight: 3, hard: true,
        wants: { gaz: ["gaz"], electrique: ["electrique"] },
        reason: t("{value} : comme vous le préférez", "{value}: كما تفضل"),
        seoQuestion: t("Chauffe-eau à gaz ou électrique ?", "سخان بالغاز أم كهربائي؟"),
        advice: t("Le gaz donne de l'eau chaude sans attendre et sans limite de quantité ; l'électrique ne demande pas de bouteille mais il faut laisser la cuve chauffer.", "الغاز يعطي ماء ساخناً فوراً وبدون حد للكمية؛ والكهربائي لا يحتاج قنينة لكن يجب انتظار تسخين الخزان."),
      },
      {
        id: "cuve", enabled: true, label: t("Cuve selon le foyer (électrique)", "الخزان حسب عدد الأفراد (كهربائي)"), group: "capacity", kind: "range", spec: "capacityL", question: "foyer", weight: 5,
        when: { spec: "fuel", in: ["electrique"] },
        ranges: { "1-2": { min: 30, max: 50 }, "3-4": { min: 50, max: 80 }, "5+": { min: 80 } },
        reason: t("{value} d'eau chaude en réserve : pour {answer}", "{value} من الماء الساخن في الخزان: لـ {answer}"),
        seoQuestion: t("Quelle capacité de chauffe-eau électrique pour {answer} ?", "ما سعة السخان الكهربائي المناسبة لـ {answer}؟"),
        advice: t("Comptez environ 25 à 30 litres par personne pour des douches à la suite.", "احسب حوالي 25 إلى 30 لتراً لكل شخص للاستحمام المتتالي."),
      },
      {
        id: "debit", enabled: true, label: t("Débit selon le foyer (gaz)", "الصبيب حسب عدد الأفراد (غاز)"), group: "capacity", kind: "range", spec: "flowLmin", question: "foyer", weight: 5,
        when: { spec: "fuel", in: ["gaz", "mixte"] },
        ranges: { "1-2": { min: 5 }, "3-4": { min: 10 }, "5+": { min: 11 } },
        reason: t("{value} : un débit pour {answer}", "{value}: صبيب مناسب لـ {answer}"),
        seoQuestion: t("Quel débit de chauffe-eau à gaz pour {answer} ?", "ما صبيب سخان الغاز المناسب لـ {answer}؟"),
        advice: t("Un 6 litres sert un robinet à la fois. Pour la douche et la cuisine en même temps, visez 10 litres ou plus.", "سخان 6 لترات يخدم صنبوراً واحداً في المرة. للدوش والمطبخ في نفس الوقت خذ 10 لترات أو أكثر."),
      },
    ],
  }),

  base({
    key: "televiseur",
    position: 7,
    icon: "tv",
    categorySlugs: ["televiseurs"],
    name: t("Téléviseur", "تلفاز"),
    article: t("un téléviseur", "تلفازاً"),
    slug: "quel-televiseur-choisir",
    title: t("Quelle taille de télévision choisir ?", "أي حجم تلفاز تختار؟"),
    intro: t(
      "La taille d'écran se choisit à la distance entre le canapé et la télé. Ensuite, une Smart TV donne accès aux applications (YouTube, Netflix…) sans boîtier.",
      "يختار حجم الشاشة حسب المسافة بين الكنبة والتلفاز. ثم يتيح التلفاز الذكي الوصول للتطبيقات (يوتيوب، نتفليكس…) بدون جهاز إضافي.",
    ),
    questions: [
      q(
        "distance",
        t("Vous serez assis à quelle distance de l'écran ?", "على أي مسافة ستجلس من الشاشة؟"),
        [
          a("d2", t("Moins de 2 m", "أقل من 2 م"), t("regarder à moins de 2 m", "المشاهدة من أقل من 2 م")),
          a("d3", t("Entre 2 et 3 m", "بين 2 و3 م"), t("regarder entre 2 et 3 m", "المشاهدة من 2 إلى 3 م")),
          a("d3plus", t("Plus de 3 m", "أكثر من 3 م"), t("regarder à plus de 3 m", "المشاهدة من أكثر من 3 م")),
        ],
        t("Dans une chambre, souvent moins de 2 m ; dans un salon, 2 à 3 m.", "في غرفة النوم غالباً أقل من 2 م؛ وفي الصالون من 2 إلى 3 م."),
      ),
      q("usage", t("Vous regardez surtout…", "تشاهد أساساً…"), [
        a("chaines", t("Les chaînes et les infos", "القنوات والأخبار")),
        a("streaming", t("Films et séries en ligne", "الأفلام والمسلسلات على الإنترنت"), t("les films et séries en ligne", "الأفلام والمسلسلات على الإنترنت")),
        a("jeux", t("Le sport et les jeux vidéo", "الرياضة وألعاب الفيديو"), t("le sport et les jeux", "الرياضة والألعاب")),
      ]),
      PRIORITY,
      BUDGET([1500, 2500, 4000]),
    ],
    criteria: [
      {
        id: "taille", enabled: true, label: t("Taille selon la distance", "الحجم حسب المسافة"), group: "capacity", kind: "range", spec: "screenIn", question: "distance", weight: 5,
        ranges: { d2: { min: 24, max: 40 }, d3: { min: 40, max: 55 }, d3plus: { min: 50 } },
        reason: t("{value} : une bonne taille pour {answer}", "{value}: حجم مناسب لـ {answer}"),
        seoQuestion: t("Quelle taille d'écran pour {answer} ?", "ما حجم الشاشة المناسب لـ {answer}؟"),
        advice: t("32 pouces pour une chambre, 43 à 50 pouces pour un salon à 2–3 m, 55 pouces et plus au-delà.", "32 بوصة لغرفة النوم، 43 إلى 50 بوصة لصالون على بعد 2–3 م، و55 بوصة فأكثر لمسافة أكبر."),
      },
      {
        id: "smart", enabled: true, label: t("Smart TV", "تلفاز ذكي"), group: "ease", kind: "match", spec: "smart", question: "usage", weight: 3,
        wants: { streaming: ["true"], jeux: ["true"] },
        reason: t("{value} TV : les applications sur l'écran, pour {answer}", "تلفاز {value}: التطبيقات على الشاشة لـ {answer}"),
        seoQuestion: t("Faut-il une Smart TV pour {answer} ?", "هل تحتاج تلفازاً ذكياً لـ {answer}؟"),
        advice: t("Une Smart TV se branche à internet (Wi-Fi) et ouvre YouTube ou Netflix sans boîtier.", "التلفاز الذكي يتصل بالإنترنت (واي فاي) ويفتح يوتيوب أو نتفليكس بدون جهاز إضافي."),
      },
      {
        id: "image", enabled: true, label: t("Qualité d'image", "جودة الصورة"), group: "fit", kind: "match", spec: "resolution", question: "usage", weight: 2,
        wants: { streaming: ["4K", "FHD"], jeux: ["4K"] },
        reason: t("Image {value} : pour {answer}", "صورة {value}: لـ {answer}"),
        seoQuestion: t("HD, Full HD ou 4K pour {answer} ?", "HD أو Full HD أو 4K لـ {answer}؟"),
        advice: t("Au-delà de 43 pouces, une image 4K reste nette même de près.", "فوق 43 بوصة تبقى صورة 4K واضحة حتى عن قرب."),
      },
    ],
  }),

  base({
    key: "lave-vaisselle",
    position: 8,
    icon: "utensils",
    categorySlugs: ["lave-vaisselle"],
    name: t("Lave-vaisselle", "غسالة صحون"),
    article: t("un lave-vaisselle", "غسالة صحون"),
    slug: "quel-lave-vaisselle-choisir",
    title: t("Quel lave-vaisselle choisir ?", "أي غسالة صحون تختار؟"),
    intro: t(
      "Un « couvert », c'est la vaisselle d'une personne pour un repas (assiettes, verre, couverts). On choisit donc le nombre de couverts selon la famille et la place dans la cuisine.",
      "« الطقم » هو أواني شخص واحد في وجبة (صحون، كأس، ملاعق). لذلك يختار عدد الأطقم حسب العائلة والمكان في المطبخ.",
    ),
    questions: [HOUSEHOLD, KITCHEN, PRIORITY, BUDGET([2500, 3500, 5000])],
    criteria: [
      {
        id: "couverts", enabled: true, label: t("Couverts selon le foyer", "الأطقم حسب عدد الأفراد"), group: "capacity", kind: "range", spec: "placeSettings", question: "foyer", weight: 5,
        ranges: { "1-2": { min: 6, max: 9 }, "3-4": { min: 9, max: 13 }, "5+": { min: 12 } },
        reason: t("{value} : adapté à {answer}", "{value}: مناسبة لـ {answer}"),
        seoQuestion: t("Combien de couverts pour {answer} ?", "كم طقماً لـ {answer}؟"),
        advice: t("6 couverts pour un couple, 12 couverts et plus pour une famille qui ne lance qu'un cycle par jour.", "6 أطقم لزوجين، و12 طقماً فأكثر لعائلة تشغل دورة واحدة في اليوم."),
      },
      {
        id: "format", enabled: true, label: t("Format selon la cuisine", "الحجم حسب المطبخ"), group: "fit", kind: "range", spec: "placeSettings", question: "cuisine", weight: 2,
        ranges: { petite: { max: 9 }, moyenne: { max: 13 } },
        reason: t("{value} : un format qui va dans {answer}", "{value}: حجم يناسب {answer}"),
        seoQuestion: t("Quel lave-vaisselle pour {answer} ?", "أي غسالة صحون لـ {answer}؟"),
        advice: t("Les modèles compacts (6 à 8 couverts) se posent sur un plan de travail ; les grands demandent une place de 60 cm.", "الموديلات الصغيرة (6 إلى 8 أطقم) توضع فوق سطح العمل؛ والكبيرة تحتاج مكاناً بعرض 60 سم."),
      },
      ENERGY(2),
    ],
  }),

  base({
    key: "petit-electromenager",
    position: 9,
    icon: "blender",
    categorySlugs: ["blenders-mixeurs", "petrins-robots", "friteuses-sans-huile", "cafe-jus", "moulins", "paninis-grills", "aspirateurs", "fers-a-repasser"],
    name: t("Petit appareil", "جهاز صغير"),
    article: t("un petit appareil", "جهازاً صغيراً"),
    slug: "quel-petit-electromenager-choisir",
    title: t("Quel petit électroménager choisir ?", "أي جهاز منزلي صغير تختار؟"),
    intro: t(
      "Pour un petit appareil, on part de ce que vous voulez faire, puis on regarde la contenance pour la famille et la puissance pour un usage fréquent.",
      "للجهاز الصغير نبدأ بما تريد القيام به، ثم ننظر إلى السعة حسب العائلة والقوة للاستعمال المتكرر.",
    ),
    questions: [
      q("besoin", t("Vous voulez…", "تريد…"), [
        a("mixer", t("Mixer, hacher", "الخلط والفرم"), t("mixer et hacher", "الخلط والفرم")),
        a("patisserie", t("Pétrir la pâte", "عجن العجين"), t("pétrir la pâte", "عجن العجين")),
        a("frire", t("Frire sans huile", "القلي بدون زيت"), t("frire sans huile", "القلي بدون زيت")),
        a("cafe", t("Café et jus", "القهوة والعصير"), t("le café et les jus", "القهوة والعصير")),
        a("moudre", t("Moudre épices et café", "طحن التوابل والقهوة"), t("moudre épices et café", "طحن التوابل والقهوة")),
        a("panini", t("Paninis et grillades", "البانيني والشواء"), t("les paninis et grillades", "البانيني والشواء")),
        a("menage", t("Aspirer ou repasser", "الكنس أو الكي"), t("le ménage et le repassage", "التنظيف والكي")),
      ]),
      HOUSEHOLD,
      q("usage", t("Vous allez l'utiliser…", "ستستعمله…"), [
        a("occasionnel", t("De temps en temps", "من حين لآخر")),
        a("regulier", t("Chaque semaine", "كل أسبوع"), t("un usage chaque semaine", "الاستعمال الأسبوعي")),
        a("intensif", t("Presque tous les jours", "تقريباً كل يوم"), t("un usage presque quotidien", "الاستعمال شبه اليومي")),
      ]),
      PRIORITY,
      BUDGET([300, 600, 1200]),
    ],
    criteria: [
      {
        id: "type", enabled: true, label: t("Type d'appareil", "نوع الجهاز"), group: "fit", kind: "match", spec: "category", question: "besoin", weight: 4, hard: true,
        wants: { mixer: ["blenders-mixeurs"], patisserie: ["petrins-robots"], frire: ["friteuses-sans-huile"], cafe: ["cafe-jus"], moudre: ["moulins"], panini: ["paninis-grills"], menage: ["aspirateurs", "fers-a-repasser"] },
        reason: t("{value} : pour {answer}", "{value}: لـ {answer}"),
      },
      {
        id: "contenance", enabled: true, label: t("Contenance selon le foyer", "السعة حسب عدد الأفراد"), group: "capacity", kind: "range", spec: "capacityL", question: "foyer", weight: 3,
        when: { spec: "category", in: ["friteuses-sans-huile", "petrins-robots"] },
        ranges: { "1-2": { min: 2, max: 6 }, "3-4": { min: 4, max: 8 }, "5+": { min: 7 } },
        reason: t("{value} : une contenance pour {answer}", "{value}: سعة مناسبة لـ {answer}"),
        seoQuestion: t("Quelle contenance de friteuse ou de pétrin pour {answer} ?", "ما سعة القلاية أو العجانة المناسبة لـ {answer}؟"),
        advice: t("Pour une friteuse sans huile, 4 à 6 litres nourrissent une famille de 4 ; pour un pétrin, 7 litres et plus pour de grosses fournées de pain.", "للقلاية بدون زيت، 4 إلى 6 لترات تكفي عائلة من 4؛ وللعجانة 7 لترات فأكثر لكميات كبيرة من الخبز."),
      },
      {
        id: "puissance", enabled: true, label: t("Puissance selon l'usage", "القوة حسب الاستعمال"), group: "capacity", kind: "range", spec: "powerW", question: "usage", weight: 2,
        ranges: { regulier: { min: 800 }, intensif: { min: 1200 } },
        reason: t("{value} : de la puissance pour {answer}", "{value}: قوة كافية لـ {answer}"),
        seoQuestion: t("Quelle puissance pour {answer} ?", "ما القوة المناسبة لـ {answer}؟"),
        advice: t("Plus de watts aide pour les pâtes lourdes et les grosses quantités.", "واط أكثر يساعد في العجين الثقيل والكميات الكبيرة."),
      },
    ],
  }),
];

export const DEFAULT_BY_KEY = new Map(DEFAULT_GUIDES.map((g) => [g.key, g]));
