/* ==========================================================================
   Nail'd it — الإعدادات
   كل حاجة بتتغير من هنا وبس.
   ========================================================================== */

window.SALON = {

  /* ---- واتساب ---- */
  // أرقام بس، بكود البلد ومن غير + أو مسافات (201114333620 = 01114333620 — رقم حجز الصالون)
  whatsapp: "201114333620",
  waMessage: "Hi, I'd like to book an appointment at Nail'd it",
  waMessageService: "Hi, I'd like to book {service} at Nail'd it",

  /* ---- انستجرام ---- */
  instagram: "https://www.instagram.com/nailedit.lounge",

  /* ---- خانات مستنية القيمة من عمرو ---- */
  address: "Maadi, Cairo",   // العنوان
  hours: "Slots at 1:00, 2:30, 4:00, 5:30, 7:00 and 8:30 PM · Open every day",   // المواعيد
  phoneNote: "", // سطر صغير تحت زرار واتساب (اختياري)

  /* ---- الفورم ---- */
  // لينك الـWeb App (شيت Nail'd it — Bookings). لو فاضي، الفورم بيرجع للاحتياطي على واتساب.
  bookingEndpoint: "https://nailedit-api.ghalia-tv-kids.workers.dev/",
  // خطة بديلة: لو الـWorker مش قابل للوصول من الشبكة، بنبعت للـApps Script مباشرة
  bookingFallback: "https://script.google.com/macros/s/AKfycbwwzrUAI65cbludWFLPlVpj1kmukuVju-H1g9H5mlPCXHp3-lyZdlVYe4A2wAmTKs7W/exec",

  // الخدمات وأسعارها ومدتها. دي نفس أسعار الشيت — عدّل من هنا وبس (الفورم بيتبني منها).
  // price: null يعني الخدمة من غير سعر ثابت (زي «Design» و«Not sure yet»).
  // Design: إضافة من غير سعر ثابت — السعر والمدة النهائية بيتحددوا حسب التصميم.
  // min: مدة زيادة مبدئية للديزاين، عمرو يقدر يظبطها من الشيت.
  // min: مدة الخدمة بالدقايق. المدة اللي الموقع بيحسب بيها المواعيد بتيجي من الشيت
  // (DURATIONS في apps-script/Code.gs) — خلّي الرقمين متساويين.
  // سطر تحت اسم المجموعة
  groupNotes: {
    "Hair By Hair": "Pick them one by one: every lash style is a separate service you can book on its own."
  },

  services: [
    // الأسعار من تقفيلات الشيت الحقيقي (نوفمبر + ديسمبر 2026): السعر الأكثر تكراراً لكل خدمة.
    // includes: اللي داخل في السعر. extra: اللي بيتحاسب زيادة.
    // group: اسم المجموعة اللي الكارت بيتعرض تحتها.
    { name: "Fake nails", price: 350, min: 60, colorOnly: true, group: "Nails",
      includes: "Full set, one colour",
      extra: "Design, French tips, charms and extra length are charged extra" },
    { name: "Refill", price: 450, min: 90, colorOnly: true, group: "Nails",
      includes: "Refill of an existing set, one colour",
      extra: "Design, French tips and charms are charged extra" },
    { name: "Hard gel", price: 500, min: 120, colorOnly: true, group: "Nails",
      includes: "Hard gel overlay, one colour",
      extra: "Design, French tips and extra length are charged extra" },
    { name: "Gel polish", price: 300, min: 90, colorOnly: true, group: "Nails",
      includes: "Gel polish on natural nails, one colour",
      extra: "Design, French tips and removing an old set are charged extra" },
    { name: "Design", price: null, min: 30, noPrice: true, group: "Nails",
      includes: "Hand-painted art, per nail or per set",
      extra: "Price depends on the design and is agreed before we start" },

    { name: "Pedicure Classic", price: 150, min: 45, colorOnly: true, group: "Feet",
      includes: "Shaping, cuticles and one colour",
      extra: "Gel polish and callus work are charged extra" },
    { name: "Pedicure VIP", price: 400, min: 60, group: "Feet" },
    { name: "Pedicure Hand", price: 150, min: 30, group: "Feet" },
    { name: "Gel feet", price: 150, min: 60, colorOnly: true, group: "Feet",
      includes: "Gel polish on toes, one colour",
      extra: "French tips, design and removal are charged extra" },

    { name: "Treatment", price: 450, min: 60, colorOnly: true, group: "Care",
      includes: "Repair treatment on your natural nails",
      extra: "Extra products and add-on treatments are charged extra" },
    { name: "Removal", price: 100, min: 30, group: "Care",
      includes: "Soak-off of gel or hard gel done at the studio",
      extra: "Removing work done elsewhere and removing design are charged extra" },
    { name: "Brow Lamination", price: null, min: 60, noPrice: true, group: "Care",
      includes: "Brow lamination",
      extra: "Tint and shaping are priced on WhatsApp" },

    // Hair By Hair: لاشات، كل ستايل بند لوحده، من غير سعر ومن غير ديبوزيت — السعر بيتقال على واتساب.
    { name: "Classic", price: null, min: 90, noPrice: true, group: "Hair By Hair",
      includes: "Classic set, one extension on each natural lash",
      extra: "Price is confirmed on WhatsApp" },
    { name: "Hybrid", price: null, min: 90, noPrice: true, group: "Hair By Hair",
      includes: "Mix of classic lashes and volume fans",
      extra: "Price is confirmed on WhatsApp" },
    { name: "Volume", price: null, min: 90, noPrice: true, group: "Hair By Hair",
      includes: "Handmade volume fans",
      extra: "Price is confirmed on WhatsApp" },
    { name: "Mega Volume", price: null, min: 90, noPrice: true, group: "Hair By Hair",
      includes: "The densest set, thinnest fans",
      extra: "Price is confirmed on WhatsApp" },
    { name: "Colored lashes", price: null, min: 90, noPrice: true, group: "Hair By Hair",
      includes: "Coloured set, buy one get one",
      extra: "One coloured set free with every coloured set. Price is confirmed on WhatsApp" },

    // تركيبات: كل واحدة بند لوحدها بسعرها، مش سعر خدمتين متجمعين.
    { name: "Fake nails + Design", price: null, min: 90, noPrice: true, group: "Sets",
      includes: "Full set with design",
      extra: "Extra length and charms are charged extra" },
    { name: "Refill + Design", price: null, min: 120, noPrice: true, group: "Sets",
      includes: "Refill with design",
      extra: "French tips and charms are charged extra" },
    { name: "Hard gel + Design", price: null, min: 150, noPrice: true, group: "Sets",
      includes: "Hard gel overlay with design",
      extra: "Extra length and charms are charged extra" },
    { name: "Refill + Gel feet", price: 600, min: 150, colorOnly: true, group: "Sets",
      includes: "Refill plus gel polish on toes",
      extra: "Design on hands or feet is charged extra" },
    { name: "Fake nails + Pedicure", price: 450, min: 105, colorOnly: true, group: "Sets",
      includes: "Full set plus a pedicure",
      extra: "Design and gel polish on toes are charged extra" },
    { name: "Pedicure + Gel polish", price: 300, min: 90, colorOnly: true, group: "Sets",
      includes: "Pedicure plus gel polish on hands",
      extra: "Design is charged extra" },
    { name: "Treatment + Gel", price: 600, min: 120, colorOnly: true, group: "Sets",
      includes: "Repair treatment plus gel polish",
      extra: "Design is charged extra" },

    { name: "Not sure yet", price: null, min: 90, group: "Care",
      includes: "We look at your nails first and agree the price together",
      extra: "Price confirmed at the studio" }
  ],

  // خدمات بتتحجز على واتساب بس (مش على الشبكة)
  whatsappOnly: [],

  // طرق الدفع اللي تظهر في الفورم
  payments: ["Cash", "InstaPay", "Visa"],

  // الديبوزيت: بيتغير من تاب Settings في الشيت (Deposit (EGP) / InstaPay /
  // Vodafone Cash / Transfer name). دي القيم الاحتياطية لو الشيت مش متوصل.
  deposit: { amount: 150, instapay: "01021902208", vodafone: "01021902206", name: "Amr" },

  // المواعيد الثابتة في اليوم (5 مواعيد × 3 بنات). نفسها اللي في
  // apps-script/Code.gs (SLOT_TIMES) — واللي بيحدد الفاضي هو الشيت.
  slots: { times: ["13:00", "14:30", "16:00", "17:30", "19:00", "20:30"] },

  // أسماء البنات زي ما بتتكتب في الشيت → الاسم اللي يظهر للعميلة
  staffNames: {
    "do7a": "Doha",
    "doha": "Doha",
    "omnia": "Omnia",
    "amnia": "Omnia",
    "gana": "Gana",
    "jana": "Gana",
    "rashel": "Rachel",
    "rachel": "Rachel",
    "fatma": "Fatma",
    "hana": "Hana",
    "gehad": "Gehad"
  }
};
