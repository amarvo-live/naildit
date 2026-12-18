/* ==========================================================================
   Nail'd it — الإعدادات
   كل حاجة بتتغير من هنا وبس.
   ========================================================================== */

window.SALON = {

  /* ---- واتساب ---- */
  // أرقام بس، بكود البلد ومن غير + أو مسافات (201021902208 = 01021902208 — رقم حجز الصالون)
  whatsapp: "201021902208",
  waMessage: "Hi, I'd like to book an appointment at Nail'd it",
  waMessageService: "Hi, I'd like to book {service} at Nail'd it",

  /* ---- انستجرام ---- */
  instagram: "https://www.instagram.com/nailedit.lounge",

  /* ---- خانات مستنية القيمة من عمرو ---- */
  address: "Maadi, Cairo",   // العنوان
  hours: "Slots at 1:00, 2:30, 4:00, 5:30 and 7:00 PM · Closed Sunday",   // المواعيد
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
  services: [
    // الأسعار من تقفيلات الشيت الحقيقي (نوفمبر + ديسمبر 2026): السعر الأكثر تكراراً لكل خدمة.
    // includes: اللي داخل في السعر. extra: اللي بيتحاسب زيادة.
    // group: اسم المجموعة اللي الكارت بيتعرض تحتها.
    { name: "Fake nails", price: 350, min: 60, colorOnly: true, group: "Nails",
      includes: "WITH COLOR ONLY \u00b7 Full set, one colour",
      extra: "Design, French tips, charms and extra length are charged extra" },
    { name: "Refill", price: 450, min: 90, colorOnly: true, group: "Nails",
      includes: "WITH COLOR ONLY \u00b7 Refill of an existing set, one colour",
      extra: "Design, French tips and charms are charged extra" },
    { name: "Hard gel", price: 500, min: 120, colorOnly: true, group: "Nails",
      includes: "WITH COLOR ONLY \u00b7 Hard gel overlay, one colour",
      extra: "Design, French tips and extra length are charged extra" },
    { name: "Gel polish", price: 300, min: 90, colorOnly: true, group: "Nails",
      includes: "WITH COLOR ONLY \u00b7 Gel polish on natural nails, one colour",
      extra: "Design, French tips and removing an old set are charged extra" },
    { name: "Design", price: null, min: 30, noPrice: true, group: "Nails",
      includes: "Hand-painted art, per nail or per set",
      extra: "Price depends on the design and is agreed before we start" },

    { name: "Pedicure", price: 150, min: 45, colorOnly: true, group: "Feet",
      includes: "WITH COLOR ONLY \u00b7 Shaping, cuticles and one colour",
      extra: "Gel polish and callus work are charged extra" },
    { name: "Gel feet", price: 150, min: 60, colorOnly: true, group: "Feet",
      includes: "WITH COLOR ONLY \u00b7 Gel polish on toes, one colour",
      extra: "French tips, design and removal are charged extra" },

    { name: "Treatment", price: 450, min: 60, colorOnly: true, group: "Care",
      includes: "WITH COLOR ONLY \u00b7 Repair treatment on your natural nails",
      extra: "Extra products and add-on treatments are charged extra" },
    { name: "Removal", price: 100, min: 30, group: "Care",
      includes: "Soak-off of gel or hard gel done at the studio",
      extra: "Removing work done elsewhere and removing design are charged extra" },
    { name: "Lashes", price: 350, min: 60, group: "Care", online: false,
      includes: "Classic set",
      extra: "Volume and refills are priced on WhatsApp" },
    { name: "Skin care", price: 250, min: 45, group: "Care", online: false,
      includes: "Basic facial",
      extra: "Add-ons are priced on WhatsApp" },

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
      includes: "WITH COLOR ONLY \u00b7 Refill plus gel polish on toes",
      extra: "Design on hands or feet is charged extra" },
    { name: "Fake nails + Pedicure", price: 450, min: 105, colorOnly: true, group: "Sets",
      includes: "WITH COLOR ONLY \u00b7 Full set plus a pedicure",
      extra: "Design and gel polish on toes are charged extra" },
    { name: "Pedicure + Gel polish", price: 300, min: 90, colorOnly: true, group: "Sets",
      includes: "WITH COLOR ONLY \u00b7 Pedicure plus gel polish on hands",
      extra: "Design is charged extra" },
    { name: "Treatment + Gel", price: 600, min: 120, colorOnly: true, group: "Sets",
      includes: "WITH COLOR ONLY \u00b7 Repair treatment plus gel polish",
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
  slots: { times: ["12:00", "13:00", "14:30", "16:00", "17:30", "19:00", "20:30"] },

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
