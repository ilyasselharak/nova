/**
 * `title` is the H1 and breadcrumb; `metaTitle` (optional) is the <title>. Body text may use
 * {shippingFee} and {freeShippingThreshold}, filled from Paramètres → Boutique so amounts never go stale.
 */
export type StaticPage = { title: string; metaTitle?: string; description: string; sections: { heading?: string; body: string[] }[] };

/**
 * Editorial pages. Before launch the owner must add the legal identity (company name, RC, ICE, address)
 * to the terms and the CNDP declaration number to the privacy page, in both languages.
 */
export const STATIC_PAGES: Record<string, StaticPage> = {
  "a-propos": {
    title: "À propos d'ElectroNova",
    description: "ElectroNova, boutique marocaine d'électroménager : notre mission, nos engagements et notre service.",
    sections: [
      {
        body: [
          "ElectroNova est une boutique en ligne d'électroménager au Maroc. Au lieu de parcourir des centaines de fiches, vous répondez à quelques questions simples (combien vous êtes à la maison, la taille de la pièce, ce qui compte pour vous) et le guide vous montre 3 appareils : le meilleur choix, le moins cher et le haut de gamme, avec les raisons écrites à partir des caractéristiques de chaque produit.",
          "Si vous savez déjà ce que vous voulez, tout le catalogue reste accessible avec ses filtres.",
        ],
      },
      {
        heading: "Nos engagements",
        body: [
          "La durée de garantie indiquée sur la fiche lorsqu'elle est connue.",
          "Des prix transparents, affichés TTC en dirhams.",
          "La livraison à domicile et le paiement à la livraison.",
          "Un service client joignable par téléphone et WhatsApp, avant et après l'achat.",
        ],
      },
    ],
  },
  "livraison-retours": {
    title: "Livraison & retours",
    metaTitle: "Livraison, paiement à la livraison et retours",
    description: "Comment se passent la livraison, le paiement à la livraison et les retours chez ElectroNova.",
    sections: [
      {
        heading: "Livraison",
        body: [
          "Les frais et les délais dépendent de votre ville. Quand ils sont connus, ils s'affichent avant de confirmer la commande ; sinon, ils vous sont donnés par téléphone avant l'envoi.",
          "Après votre commande, notre équipe vous appelle pour confirmer les appareils, l'adresse et le jour de livraison.",
        ],
      },
      {
        heading: "Paiement",
        body: ["Le paiement se fait en espèces à la livraison. Vérifiez votre colis devant le livreur avant de payer."],
      },
      {
        heading: "Retours",
        body: [
          "Vous bénéficiez du droit de rétractation prévu par la loi n° 31-08 sur la protection du consommateur. Pour un retour, contactez-nous avec votre numéro de commande : les conditions vous sont expliquées par téléphone.",
        ],
      },
      {
        heading: "Garantie",
        body: ["La garantie est indiquée sur la fiche du produit quand elle est connue. Sinon, demandez-la avant de commander."],
      },
    ],
  },

  contact: {
    title: "Contactez-nous",
    description: "Contactez le service client ElectroNova par téléphone, WhatsApp ou email.",
    sections: [
      {
        body: [
          "Notre équipe vous conseille et suit vos commandes.",
          "Les coordonnées (téléphone, WhatsApp, email et adresse) sont indiquées ci-dessous et en bas de chaque page.",
        ],
      },
    ],
  },
  "conditions-generales": {
    title: "Conditions générales de vente",
    description: "Conditions générales de vente de la boutique en ligne ElectroNova.",
    sections: [
      { heading: "1. Objet", body: ["Les présentes conditions régissent les ventes conclues sur le site ElectroNova entre ElectroNova et toute personne effectuant un achat."] },
      { heading: "2. Prix", body: ["Les prix sont indiqués en dirhams marocains toutes taxes comprises. Les frais de livraison sont précisés avant la validation de la commande."] },
      { heading: "3. Commande", body: ["La commande est confirmée par téléphone par notre service client. ElectroNova se réserve le droit d'annuler toute commande en cas d'indisponibilité ou d'informations erronées."] },
      { heading: "4. Paiement", body: ["Le paiement s'effectue en espèces à la livraison."] },
      { heading: "5. Livraison et retours", body: ["Voir la page Livraison & retours."] },
      { heading: "6. Droit applicable", body: ["Les présentes conditions sont soumises au droit marocain, notamment la loi n° 31-08 édictant des mesures de protection du consommateur."] },
    ],
  },
  confidentialite: {
    title: "Politique de confidentialité",
    description: "Comment ElectroNova collecte et protège vos données personnelles.",
    sections: [
      {
        body: [
          "Les données collectées lors de votre commande (nom, téléphone, adresse, email) sont utilisées uniquement pour traiter et livrer votre commande et assurer le service après-vente.",
          "Conformément à la loi n° 09-08 relative à la protection des personnes physiques à l'égard du traitement des données à caractère personnel, vous disposez d'un droit d'accès, de rectification et d'opposition.",
          "Vos données ne sont pas vendues à des tiers.",
        ],
      },
    ],
  },
};

/**
 * Arabic versions (faithful translations of the French pages above). Placeholders are kept as
 * the same information and must be completed with the French ones. Legal pages should be reviewed by a lawyer.
 */
export const STATIC_PAGES_AR: Record<keyof typeof STATIC_PAGES, StaticPage> = {
  "a-propos": {
    title: "من نحن — إلكترونوفا",
    description: "إلكترونوفا، متجر مغربي للأجهزة المنزلية: مهمتنا والتزاماتنا وخدمتنا.",
    sections: [
      {
        body: [
          "إلكترونوفا متجر إلكتروني للأجهزة المنزلية في المغرب. بدل تصفح مئات البطاقات، تجيب عن بعض الأسئلة البسيطة (كم عدد أفراد البيت، مساحة الغرفة، ما يهمك أكثر) فيعرض لك الدليل 3 أجهزة: الاختيار الأفضل، والأرخص، والأعلى فئة، مع الأسباب المكتوبة انطلاقاً من مواصفات كل منتج.",
          "إذا كنت تعرف ما تريد، فكل المنتجات متاحة مع خيارات التصفية.",
        ],
      },
      {
        heading: "التزاماتنا",
        body: [
          "مدة الضمان مذكورة في صفحة المنتج عندما تكون معروفة.",
          "أسعار واضحة، معروضة بالدرهم وشاملة للضرائب.",
          "التوصيل إلى المنزل والدفع عند الاستلام.",
          "خدمة عملاء متاحة عبر الهاتف وواتساب، قبل الشراء وبعده.",
        ],
      },
    ],
  },
  "livraison-retours": {
    title: "التوصيل والإرجاع",
    metaTitle: "التوصيل والدفع عند الاستلام والإرجاع",
    description: "كيف يتم التوصيل والدفع عند الاستلام والإرجاع لدى إلكترونوفا.",
    sections: [
      {
        heading: "التوصيل",
        body: [
          "المصاريف والمدة تختلف حسب مدينتك. عندما تكون معروفة تظهر قبل تأكيد الطلب، وإلا نخبرك بها عبر الهاتف قبل الإرسال.",
          "بعد طلبك، يتصل بك فريقنا لتأكيد الأجهزة والعنوان ويوم التوصيل.",
        ],
      },
      {
        heading: "الدفع",
        body: ["الدفع نقداً عند الاستلام. تحقق من طردك أمام عامل التوصيل قبل الدفع."],
      },
      {
        heading: "الإرجاع",
        body: [
          "تستفيد من حق التراجع المنصوص عليه في القانون رقم 31-08 المتعلق بحماية المستهلك. للإرجاع، تواصل معنا برقم طلبك: نشرح لك الشروط عبر الهاتف.",
        ],
      },
      {
        heading: "الضمان",
        body: ["الضمان مذكور في صفحة المنتج عندما يكون معروفاً، وإلا اسأل عنه قبل الطلب."],
      },
    ],
  },

  contact: {
    title: "اتصلوا بنا",
    description: "تواصلوا مع خدمة عملاء إلكترونوفا عبر الهاتف أو واتساب أو البريد الإلكتروني.",
    sections: [
      {
        body: [
          "فريقنا رهن إشارتكم لتقديم النصيحة وتتبع طلباتكم.",
          "معلومات الاتصال (الهاتف، واتساب، البريد الإلكتروني والعنوان) مذكورة أدناه وفي أسفل كل صفحة.",
        ],
      },
    ],
  },
  "conditions-generales": {
    title: "الشروط العامة للبيع",
    description: "الشروط العامة للبيع في متجر إلكترونوفا الإلكتروني.",
    sections: [
      { heading: "1. الموضوع", body: ["تنظم هذه الشروط عمليات البيع المبرمة على موقع إلكترونوفا بين إلكترونوفا وكل شخص يقوم بعملية شراء."] },
      { heading: "2. الأسعار", body: ["الأسعار معروضة بالدرهم المغربي شاملة لجميع الضرائب. تُحدَّد مصاريف التوصيل قبل تأكيد الطلب."] },
      { heading: "3. الطلب", body: ["تؤكد خدمة العملاء الطلب عبر الهاتف. تحتفظ إلكترونوفا بحق إلغاء أي طلب في حالة عدم توفر المنتج أو عدم صحة المعلومات."] },
      { heading: "4. الدفع", body: ["يتم الدفع نقداً عند الاستلام."] },
      { heading: "5. التوصيل والإرجاع", body: ["انظروا صفحة التوصيل والإرجاع."] },
      { heading: "6. القانون المطبق", body: ["تخضع هذه الشروط للقانون المغربي، ولا سيما القانون رقم 31.08 القاضي بتحديد تدابير لحماية المستهلك."] },
    ],
  },
  confidentialite: {
    title: "سياسة الخصوصية",
    description: "كيف تجمع إلكترونوفا بياناتكم الشخصية وتحميها.",
    sections: [
      {
        body: [
          "تُستعمل البيانات المجمّعة أثناء طلبكم (الاسم، الهاتف، العنوان، البريد الإلكتروني) فقط لمعالجة طلبكم وتوصيله وضمان خدمة ما بعد البيع.",
          "طبقاً للقانون رقم 09.08 المتعلق بحماية الأشخاص الذاتيين تجاه معالجة المعطيات ذات الطابع الشخصي، لكم حق الولوج والتصحيح والتعرض.",
          "لا تُباع بياناتكم أبداً لأي طرف ثالث.",
        ],
      },
    ],
  },
};
