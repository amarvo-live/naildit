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
  hours: "Closed Sunday",     // المواعيد
  phoneNote: "", // سطر صغير تحت زرار واتساب (اختياري)

  /* ---- الفورم ---- */
  // لينك الـWeb App (شيت Nail'd it — Bookings). لو فاضي، الفورم بيرجع للاحتياطي على واتساب.
  bookingEndpoint: "https://script.google.com/macros/s/AKfycbwwzrUAI65cbludWFLPlVpj1kmukuVju-H1g9H5mlPCXHp3-lyZdlVYe4A2wAmTKs7W/exec",

  // الخدمات وأسعارها ومدتها. دي نفس أسعار الشيت — عدّل من هنا وبس (الفورم بيتبني منها).
  // price: null يعني الخدمة من غير سعر ثابت (زي «Design» و«Not sure yet»).
  // Design: إضافة من غير سعر ثابت — السعر والمدة النهائية بيتحددوا حسب التصميم.
  // min: مدة زيادة مبدئية للديزاين، عمرو يقدر يظبطها من الشيت.
  // min: مدة الخدمة بالدقايق. المدة اللي الموقع بيحسب بيها المواعيد بتيجي من الشيت
  // (DURATIONS في apps-script/Code.gs) — خلّي الرقمين متساويين.
  services: [
    { name: "Fake nails", price: 350, min: 60 },
    { name: "Refill", price: 450, min: 90 },
    { name: "Hard gel", price: 500, min: 120 },
    { name: "Gel polish", price: 350, min: 90 },
    { name: "Design", price: null, min: 30 },
    { name: "Pedicure", price: 150, min: 45 },
    { name: "Gel feet", price: 150, min: 60 },
    { name: "Lashes", price: 200, min: 60 },
    { name: "Treatment", price: 450, min: 60 },
    { name: "Skin care", price: 250, min: 45 },
    { name: "Removal", price: 100, min: 30 },
    { name: "Not sure yet", price: null, min: 90 }
  ],

  // طرق الدفع اللي تظهر في الفورم
  payments: ["Cash", "InstaPay", "Visa"],

  // مواعيد الحجز المعروضة في الفورم (ساعة البداية والنهاية بنظام 24 ساعة)
  slots: { start: 12, end: 21, step: 30 },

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
