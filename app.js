/* ==========================================================================
   Nail'd it — سكربت الصفحة
   ========================================================================== */
(function () {
  "use strict";

  var cfg = window.SALON || {};

  var MONTHS = ["January", "February", "March", "April", "May", "June",
                "July", "August", "September", "October", "November", "December"];
  var DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

  /* ================= أدوات صغيرة ================= */

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function digitsOnly(s) { return String(s || "").replace(/[^0-9]/g, ""); }

  function normalizePhone(raw) {
    var d = digitsOnly(raw);
    if (d.indexOf("0020") === 0) d = d.slice(4);
    if (d.indexOf("20") === 0 && d.length === 12) d = "0" + d.slice(2);
    return d;
  }

  function pad(n) { return n < 10 ? "0" + n : String(n); }

  function isoDate(d) {
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  }

  // 15:00 → 3:00 م
  function prettyTime(hhmm) {
    var parts = String(hhmm).split(":");
    var h = parseInt(parts[0], 10);
    var m = parts[1] || "00";
    var suffix = h < 12 ? "AM" : "PM";
    var h12 = h % 12; if (h12 === 0) h12 = 12;
    return h12 + ":" + m + " " + suffix;
  }

  // "2026-12-16" → "الثلاثاء 16 ديسمبر 2026"
  function prettyDate(iso) {
    var p = String(iso).split("-");
    var d = new Date(parseInt(p[0], 10), parseInt(p[1], 10) - 1, parseInt(p[2], 10));
    return DAYS[d.getDay()] + " " + d.getDate() + " " + MONTHS[d.getMonth()] + " " + d.getFullYear();
  }

  /* ================= واتساب ================= */

  function waLink(service) {
    var num = digitsOnly(cfg.whatsapp);
    var msg = service
      ? String(cfg.waMessageService || cfg.waMessage || "").replace("{service}", service)
      : (cfg.waMessage || "");
    var base = "https://wa.me/" + num;
    return msg ? base + "?text=" + encodeURIComponent(msg) : base;
  }

  function wireWhatsApp() {
    $$("[data-wa]").forEach(function (el) {
      el.setAttribute("href", waLink(el.getAttribute("data-service") || ""));
      el.setAttribute("target", "_blank");
      el.setAttribute("rel", "noopener");
    });
  }

  function wireInstagram() {
    if (!cfg.instagram) return;
    $$("[data-ig]").forEach(function (el) { el.setAttribute("href", cfg.instagram); });
  }

  /* ================= خانات الإعدادات ================= */

  function fillConfigFields() {
    $$("[data-config]").forEach(function (el) {
      var key = el.getAttribute("data-config");
      var val = cfg[key];
      if (val) {
        el.textContent = val;
        el.classList.remove("is-empty");
      }
    });
  }

  /* ================= الفورم ================= */

  var form, doneBox, statusEl, timeSelect, dateInput, nameInput, phoneInput,
      servicePicker, paymentPicker, totalRow, totalValue, totalDuration, totalNote;

  var UNSURE = "Not sure yet";

  /* ================= الخدمات وطريقة الدفع ================= */

  function renderPickers() {
    if (servicePicker) {
      servicePicker.innerHTML = "";
      (cfg.services || []).forEach(function (s) {
        if (s.online === false) return;   // خدمات واتساب بس مش بتظهر في الفورم
        var label = document.createElement("label");
        label.className = "chip";
        var input = document.createElement("input");
        input.type = "checkbox";
        input.name = "services";
        input.value = s.name;
        if (s.price != null) input.setAttribute("data-price", String(s.price));
        var face = document.createElement("span");
        face.className = "chip-face";
        face.appendChild(document.createTextNode(s.name));
        if (s.price != null) {
          var em = document.createElement("em");
          em.textContent = s.price + " EGP";
          face.appendChild(em);
        }
        label.appendChild(input);
        label.appendChild(face);
        servicePicker.appendChild(label);
      });
    }

    if (paymentPicker) {
      paymentPicker.innerHTML = "";
      (cfg.payments || []).forEach(function (p) {
        var label = document.createElement("label");
        label.className = "chip";
        var input = document.createElement("input");
        input.type = "radio";
        input.name = "payment";
        input.value = p;
        var face = document.createElement("span");
        face.className = "chip-face";
        face.textContent = p;
        label.appendChild(input);
        label.appendChild(face);
        paymentPicker.appendChild(label);
      });
    }
  }

  // الخدمات بتيجي من تاب Services في الشيت (?action=services).
  // config.js بيفضل احتياطي لو الشيت مش متوصل.
  function loadServices() {
    if (!cfg.bookingEndpoint) return;
    fetch(endpointUrl("action=services"), { cache: "no-store" })
      .then(function (r) { return r.json(); })
      .then(function (out) {
        if (!out || !out.ok || !out.services || !out.services.length) return;
        if (out.deposit) cfg.deposit = out.deposit;
        cfg.services = out.services.map(function (s) {
          return {
            name: s.name,
            price: (s.price === null || s.price === undefined) ? null : Number(s.price),
            min: Number(s.min) || 0,
            online: s.online !== false
          };
        });
        renderPickers();
        renderServiceCards();
        updateTotal();
        applyDeposit();
      })
      .catch(function () {});
  }

  function buildCard(s) {
    var card = document.createElement("article");
    card.className = "card";
    var top = document.createElement("div");
    top.className = "card-top";
    var h = document.createElement("h4");
    h.textContent = s.name;
    top.appendChild(h);
    var price = document.createElement("p");
    price.className = "price";
    var link = document.createElement("a");
    link.className = "card-link";
    card.appendChild(top);
    card.appendChild(price);
    card.appendChild(link);
    return card;
  }

  function renderServiceCards() {
    var cards = $$("#services article.card");
    var byName = {};
    cards.forEach(function (card) {
      var h = $("h4", card);
      if (h) byName[h.textContent.trim()] = card;
    });
    var groups = $$("#services .cards");
    var lastGroup = groups.length ? groups[groups.length - 1] : null;

    (cfg.services || []).forEach(function (s) {
      var card = byName[s.name];
      if (!card) {
        card = buildCard(s);
        if (lastGroup) lastGroup.appendChild(card);
        byName[s.name] = card;
      }
      var priceEl = $(".price", card);
      if (priceEl) {
        if (s.price === null) {
          priceEl.textContent = (s.name === "Design") ? "Extra · priced by design" : "Price confirmed on WhatsApp";
        } else {
          priceEl.innerHTML = "From <strong>EGP " + s.price + "</strong>";
        }
      }
      var link = $(".card-link", card);
      if (!link) return;
      if (s.online) {
        link.removeAttribute("data-wa");
        link.removeAttribute("data-service");
        link.removeAttribute("target");
        link.removeAttribute("rel");
        link.setAttribute("href", "#book");
        link.setAttribute("data-service-pick", s.name);
        link.textContent = "Book " + s.name.toLowerCase();
      } else {
        link.removeAttribute("data-service-pick");
        link.setAttribute("data-wa", "");
        link.setAttribute("data-service", s.name);
        link.setAttribute("href", waLink(s.name));
        link.setAttribute("target", "_blank");
        link.setAttribute("rel", "noopener");
        link.textContent = "Book on WhatsApp";
      }
    });

    cards.forEach(function (card) {
      var h = $("h4", card);
      if (!h) return;
      var name = h.textContent.trim();
      var found = (cfg.services || []).some(function (s) { return s.name === name; });
      if (!found && card.parentNode) card.parentNode.removeChild(card);
    });
  }

  function selectedServices() {
    if (!servicePicker) return [];
    return $$('input[name="services"]:checked', servicePicker).map(function (i) { return i.value; });
  }

  function selectedPayment() {
    var el = paymentPicker ? $('input[name="payment"]:checked', paymentPicker) : null;
    return el ? el.value : "";
  }

  function servicesTotal(names) {
    var map = {};
    (cfg.services || []).forEach(function (s) { if (s.price != null) map[s.name] = s.price; });
    var sum = 0, priced = 0;
    names.forEach(function (n) {
      if (map[n] != null) { sum += map[n]; priced += 1; }
    });
    return { sum: sum, priced: priced };
  }

  function prettyDuration(mins) {
    var h = Math.floor(mins / 60), m = mins % 60;
    var out = "";
    if (h === 1) out = "1 hr";
    else if (h > 1) out = h + " hrs";
    if (m) out = out ? out + " " + m + " min" : m + " min";
    return out || (mins + " min");
  }

  function servicesMinutes(names) {
    var map = {};
    (cfg.services || []).forEach(function (s) { map[s.name] = s.min || 0; });
    var sum = 0;
    names.forEach(function (n) { sum += map[n] || 0; });
    return sum;
  }

  // مبلغ الديبوزيت والرقمين بيجوا من تاب Settings في الشيت (?action=services)
  function depositData() {
    var d = cfg.deposit || {};
    return {
      amount: Number(d.amount) > 0 ? Number(d.amount) : 150,
      instapay: d.instapay || "01021902208",
      vodafone: d.vodafone || "01021902206",
      name: d.name || "Amr"
    };
  }

  function applyDeposit() {
    var d = depositData();
    var pairs = [
      ["#depositAmount", d.amount], ["#doneDepositAmount", d.amount],
      ["#depositAmount2", d.amount], ["#doneDepositAmount2", d.amount],
      ["#depositInstapay", d.instapay], ["#doneInstapay", d.instapay],
      ["#depositVodafone", d.vodafone], ["#doneVodafone", d.vodafone],
      ["#depositName", d.name], ["#doneDepositName", d.name]
    ];
    pairs.forEach(function (p) {
      var el = document.querySelector(p[0]);
      if (el) el.textContent = String(p[1]);
    });
  }

  function updateTotal() {
    if (!totalRow) return;
    var names = selectedServices();
    var t = servicesTotal(names);
    if (!names.length) { totalRow.hidden = true; return; }

    totalValue.textContent = String(t.sum);
    var mins = servicesMinutes(names);
    var hasDesign = names.indexOf("Design") !== -1;
    if (totalDuration) {
      totalDuration.textContent = mins
        ? "About " + prettyDuration(mins) + (hasDesign ? " + design time" : "")
        : "";
    }
    if (totalNote) {
      totalNote.textContent = hasDesign
        ? "Design is an extra: the price and the final time depend on the design."
        : "";
      totalNote.hidden = !hasDesign;
    }
    totalRow.hidden = false;
  }

  function endpointUrl(params) {
    var base = cfg.bookingEndpoint || "";
    if (!base) return "";
    return base + (base.indexOf("?") === -1 ? "?" : "&") + params;
  }

  // المواعيد: من الشيت لو الفورم متوصل، وإلا من الإعدادات
  function refreshSlots() {
    if (!timeSelect) return;
    var prev = timeSelect.value;
    var services = selectedServices();
    var date = dateInput ? dateInput.value : "";

    function reset(text, disabled) {
      timeSelect.innerHTML = "";
      var o = document.createElement("option");
      o.value = ""; o.disabled = true; o.selected = true;
      o.textContent = text;
      timeSelect.appendChild(o);
      timeSelect.disabled = !!disabled;
    }

    if (!cfg.bookingEndpoint) {
      reset("Select", false);
      buildSlots();
      if (prev) timeSelect.value = prev;
      return;
    }

    if (!date || !services.length) {
      reset("Pick services and a day first", true);
      return;
    }

    reset("Looking for times…", true);

    fetch(endpointUrl("action=slots&date=" + encodeURIComponent(date)
                      + "&services=" + encodeURIComponent(services.join(","))),
          { method: "GET", redirect: "follow" })
      .then(function (res) { return res.json(); })
      .then(function (out) {
        if (!out || !out.ok) throw new Error("slots");
        var slots = out.slots || [];
        if (!slots.length) {
          reset("No free times that day, try another day", true);
          return;
        }
        reset("Select", false);
        slots.forEach(function (t) {
          var o = document.createElement("option");
          o.value = t;
          o.textContent = prettyTime(t);
          timeSelect.appendChild(o);
        });
        if (prev && slots.indexOf(prev) !== -1) timeSelect.value = prev;
      })
      .catch(function () {
        // لو الشيت مش راضي يرد، منقفلش الفورم: المواعيد الثابتة وبس
        reset("Select", false);
        buildSlots();
        if (prev) timeSelect.value = prev;
      });
  }

  function buildSlots() {
    if (!timeSelect) return;
    var s = cfg.slots || {};
    if (s.times && s.times.length) {
      s.times.forEach(function (value) {
        var opt = document.createElement("option");
        opt.value = value;
        opt.textContent = prettyTime(value);
        timeSelect.appendChild(opt);
      });
      return;
    }
    var start = s.start || 13, end = s.end || 19, step = s.step || 90;
    for (var mins = start * 60; mins <= end * 60; mins += step) {
      var h = Math.floor(mins / 60), m = mins % 60;
      var value = pad(h) + ":" + pad(m);
      var opt = document.createElement("option");
      opt.value = value;
      opt.textContent = prettyTime(value);
      timeSelect.appendChild(opt);
    }
  }

  function setDateBounds() {
    if (!dateInput) return;
    var today = new Date();
    var max = new Date();
    max.setDate(max.getDate() + 90);
    dateInput.min = isoDate(today);
    dateInput.max = isoDate(max);
  }

  function clearErrors() {
    $$(".field-error").forEach(function (p) { p.textContent = ""; });
    $$(".field.has-error").forEach(function (f) { f.classList.remove("has-error"); });
    if (statusEl) { statusEl.textContent = ""; statusEl.className = "form-status"; }
  }

  function setError(name, msg) {
    var box = $('[data-error-for="' + name + '"]');
    if (box) {
      box.textContent = msg;
      var field = box.closest(".field");
      if (field) field.classList.add("has-error");
    }
  }

  function validate(data) {
    var ok = true;

    if (!data.name || data.name.length < 2) {
      setError("name", "Please enter your name");
      ok = false;
    }

    if (!/^01[0125][0-9]{8}$/.test(data.phone)) {
      setError("phone", "Egyptian mobile number, 11 digits starting with 01");
      ok = false;
    }

    if (!data.services || !data.services.length) {
      setError("services", "Pick at least one service");
      ok = false;
    }

    if (!data.payment) {
      setError("payment", "Pick a payment method");
      ok = false;
    }

    if (!data.date) {
      setError("date", "Pick a day");
      ok = false;
    } else {
      var picked = new Date(data.date + "T00:00:00");
      var today = new Date(); today.setHours(0, 0, 0, 0);
      if (isNaN(picked.getTime()) || picked < today) {
        setError("date", "Pick today or a later day");
        ok = false;
      } else if (picked.getDay() === 0) {
        setError("date", "We are closed on Sunday. Please pick another day.");
        ok = false;
      }
    }

    if (!data.time) {
      setError("time", "Pick a time");
      ok = false;
    }

    return ok;
  }

  // كود الحجز بيتولد في المتصفح، فالعميلة تشوفه على طول حتى لو الشبكة قطعت
  function newCode() {
    var chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    var out = "";
    for (var i = 0; i < 6; i++) out += chars.charAt(Math.floor(Math.random() * chars.length));
    return out;
  }

  function postBooking(data) {
    return fetch(cfg.bookingEndpoint, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(data),
      redirect: "follow"
    }).then(function (res) { return res.json(); });
  }

  // الإرسال بـGET على Web App مع mode:'no-cors' — بيتنفّذ على السيرفر حتى لو المتصفح
  // مش قادر يقرأ الرد، وبيتخطى الـCORS نهائيًا.
  function bookViaGet(data) {
    var q = endpointUrl("action=book"
      + "&code=" + encodeURIComponent(data.code || "")
      + "&name=" + encodeURIComponent(data.name || "")
      + "&phone=" + encodeURIComponent(data.phone || "")
      + "&services=" + encodeURIComponent((data.services || []).join(","))
      + "&total=" + encodeURIComponent(data.total || 0)
      + "&payment=" + encodeURIComponent(data.payment || "")
      + "&day=" + encodeURIComponent(data.date || "")
      + "&time=" + encodeURIComponent(data.time || "")
      + "&hp=");
    return fetch(q, { mode: "no-cors", cache: "no-store" })
      .then(function () { return true; })
      .catch(function () { return false; });
  }

  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  function checkStatus(data) {
    return fetch(endpointUrl("action=status&code=" + encodeURIComponent(data.code)
      + "&phone=" + encodeURIComponent(data.phone)), { cache: "no-store" })
      .then(function (r) { return r.json(); })
      .then(function (out) { return !!(out && out.ok && out.found); })
      .catch(function () { return false; });
  }

  function bookingMessage(data) {
    var lines = [
      "Booking from the website",
      "Name: " + data.name,
      "Mobile: " + data.phone,
      "Services: " + data.services.join(" + ")
    ];
    if (data.services.indexOf("Design") !== -1) lines.push("Design: extra, priced by design");
    if (data.total) lines.push("Total from: EGP " + data.total + " (without design)");
    if (data.payment) lines.push("Payment: " + data.payment);
    var dep = depositData();
    lines.push("Deposit: EGP " + dep.amount + " - InstaPay " + dep.instapay
      + " / Vodafone Cash " + dep.vodafone + " (name " + dep.name + ")");
    lines.push("Your slot is held for now. It's confirmed as soon as the EGP " + dep.amount
      + " deposit arrives — if it doesn't, we'll release the slot to other clients.");
    lines.push("الموعد محجوز لك مؤقتًا، ويتأكد أول ما يوصل الديبوزيت. لو مجاش، بنرجّع الموعد لعميلة تانية.");
    lines.push("Transfer screenshot attached");
    lines.push("Day: " + prettyDate(data.date));
    lines.push("Time: " + prettyTime(data.time));
    if (data.code) lines.push("Booking code: " + data.code);
    return lines.join("\n");
  }

  function showDone(data, opts) {
    opts = opts || {};
    var list = $("#doneList");
    list.innerHTML = "";
    var rows = [
      ["Name", data.name],
      ["Services", data.services.join(" + ")],
      ["Day", prettyDate(data.date)],
      ["Time", prettyTime(data.time)],
      ["Mobile", data.phone]
    ];
    if (data.total) rows.push(["Total from", "EGP " + data.total]);
    if (data.payment) rows.push(["Payment", data.payment]);
    var dep = depositData();
    rows.push(["Deposit", "EGP " + dep.amount + " (" + dep.name + ")"]);
    rows.push(["Status", "Pending deposit"]);

    rows.forEach(function (row) {
      var li = document.createElement("li");
      var k = document.createElement("span"); k.className = "k"; k.textContent = row[0];
      var v = document.createElement("span"); v.className = "v"; v.textContent = row[1];
      li.appendChild(k); li.appendChild(v);
      list.appendChild(li);
    });

    var doneWa = $("#doneWa");
    doneWa.setAttribute("href", "https://wa.me/" + digitsOnly(cfg.whatsapp)
      + "?text=" + encodeURIComponent(bookingMessage(data)));
    doneWa.setAttribute("target", "_blank");
    doneWa.setAttribute("rel", "noopener");

    var codeBox = document.getElementById("doneCode");
    var codeVal = document.getElementById("doneCodeValue");
    var codeLbl = codeBox ? codeBox.querySelector(".done-code-label") : null;
    if (codeLbl) codeLbl.textContent = opts.unverified ? "Your reference (send it on WhatsApp)" : "Your booking code";
    if (codeBox && codeVal && data.code) {
      codeVal.textContent = data.code;
      codeBox.hidden = false;
    }

    var note = document.getElementById("doneNote");
    if (note) {
      if (opts.unverified) {
        note.hidden = false;
        note.textContent = "Your booking is not saved in our system yet \u2014 WhatsApp just opened with your code, time and services. Send it and we will add the booking and hold the slot for you.";
      } else if (cfg.bookingEndpoint) {
        note.hidden = false;
      }
    }

    form.hidden = true;
    doneBox.hidden = false;
    doneBox.scrollIntoView({ block: "center", behavior: "smooth" });
  }

  function submitBooking(data, button) {
    var label = $(".submit-label", button);

    function working(on) {
      button.disabled = on;
      if (label) label.textContent = on ? "Sending\u2026" : "Confirm booking";
    }

    // مفيش endpoint متظبط: الحجز يروح على واتساب
    if (!cfg.bookingEndpoint) {
      if (!data.code) data.code = newCode();
      window.open("https://wa.me/" + digitsOnly(cfg.whatsapp)
        + "?text=" + encodeURIComponent(bookingMessage(data)), "_blank", "noopener");
      showDone(data);
      return;
    }

    // الكود بيتولد هنا — والعميلة تشوف التأكيد على طول، والطلب يمشي في الخلفية
    if (!data.code) data.code = newCode();
    statusEl.className = "form-status";
    statusEl.textContent = "";

    // واتساب يفتح على طول برسالة فيها الكود والموعد — حتى لو النت قطع أو السيرفر ماردش
    try {
      window.open("https://wa.me/" + digitsOnly(cfg.whatsapp)
        + "?text=" + encodeURIComponent(bookingMessage(data)), "_blank", "noopener");
    } catch (openErr) {}

    showDone(data);
    working(false);

    function failSoft() {
      var note = document.getElementById("doneNote");
      if (note) {
        note.hidden = false;
        note.textContent = "We could not reach our booking system from your network, so please tap Send on WhatsApp below \u2014 your code and time are already in the message and we will hold the slot for you.";
      }
    }

    function realError(msg, alternatives) {
      doneBox.hidden = true;
      form.hidden = false;
      statusEl.className = "form-status is-error";
      statusEl.textContent = msg;
      if (alternatives) refreshSlots();
    }

    function handled(out) {
      if (out && out.ok) {
        if (out.code && out.code !== data.code) {
          data.code = String(out.code).toUpperCase();
          var codeVal = document.getElementById("doneCodeValue");
          if (codeVal) codeVal.textContent = data.code;
        }
        return true;
      }
      if (out && out.error === "closed_day") {
        realError("The studio is closed that day. Please pick another day.");
        return true;
      }
      if (out && out.error === "slot_taken") {
        var alt = (out.alternatives || []).map(prettyTime).join(" \u00b7 ");
        realError(alt ? "That time was just taken. Still free: " + alt
                      : "That time was just taken. Please try another day or time.", true);
        return true;
      }
      return false;
    }

    function setNote(txt) {
      var note = document.getElementById("doneNote");
      if (note) { note.hidden = false; note.textContent = txt; }
      var cb = document.getElementById("doneCode");
      var lbl = cb ? cb.querySelector(".done-code-label") : null;
      if (lbl) lbl.textContent = "Your reference (send it on WhatsApp)";
    }
    function clearNote() {
      var note = document.getElementById("doneNote");
      if (note) { note.hidden = true; note.textContent = ""; }
    }

    function verify(attempt) {
      return wait(2000).then(function () { return checkStatus(data); }).then(function (found) {
        if (found) { clearNote(); return true; }
        if (attempt >= 2) {
          setNote("We could not confirm your booking in our system from this network. WhatsApp just opened with your code, time and services \u2014 send it and we will add the booking and hold the slot for you.");
          return false;
        }
        return bookViaGet(data).then(function () { return verify(attempt + 1); });
      });
    }

    bookViaGet(data).then(function () { return verify(1); }).catch(function () {
      setNote("We could not confirm your booking in our system from this network. WhatsApp just opened with your code, time and services \u2014 send it and we will add the booking and hold the slot for you.");
    });
  }

  function wireForm() {
    form = $("#bookingForm");
    if (!form) return;

    doneBox = $("#bookDone");
    statusEl = $(".form-status", form);
    timeSelect = $("#f-time");
    dateInput = $("#f-date");
    nameInput = $("#f-name");
    phoneInput = $("#f-phone");
    servicePicker = $("#servicePicker");
    paymentPicker = $("#paymentPicker");
    totalRow = $("#totalRow");
    totalValue = $("#totalValue");
    totalDuration = $("#totalDuration");
    totalNote = $("#totalNote");

    renderPickers();
    refreshSlots();
    setDateBounds();

    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      clearErrors();

      var services = selectedServices();
      var data = {
        name: (nameInput.value || "").trim().replace(/\s+/g, " "),
        phone: normalizePhone(phoneInput.value),
        services: services,
        total: servicesTotal(services).sum,
        payment: selectedPayment(),
        date: dateInput.value,
        time: timeSelect.value,
        hp: (document.getElementById("f-hp") || {}).value || "",
        source: "website"
      };

      if (!validate(data)) {
        var firstErr = $(".field.has-error input, .field.has-error select");
        if (firstErr) firstErr.focus();
        return;
      }

      submitBooking(data, form.querySelector(".submit-btn, .form-submit"));
    });

    // اختيار خدمة من الكروت بيعلّم عليها في الفورم
    $$("[data-service-pick]").forEach(function (el) {
      el.addEventListener("click", function () {
        var name = el.getAttribute("data-service-pick");
        var box = servicePicker ? $('input[name="services"][value="' + name + '"]', servicePicker) : null;
        if (box) {
          box.checked = true;
          $$('input[name="services"]', servicePicker).forEach(function (i) {
            if (i !== box && i.value === UNSURE) i.checked = false;
          });
          updateTotal();
        }
        setTimeout(function () { nameInput.focus({ preventScroll: true }); }, 400);
      });
    });

    // «مش عارفة لسه» لوحدها، وأي خدمة تانية بتشيلها
    if (servicePicker) {
      servicePicker.addEventListener("change", function (ev) {
        var box = ev.target;
        if (!box || box.type !== "checkbox") return;
        if (box.checked) {
          $$('input[name="services"]', servicePicker).forEach(function (i) {
            if (i === box) return;
            if (box.value === UNSURE || i.value === UNSURE) i.checked = false;
          });
        }
        updateTotal();
        refreshSlots();
      });
    }

    if (dateInput) dateInput.addEventListener("change", refreshSlots);

    var again = $("#doneAgain");
    if (again) {
      again.addEventListener("click", function () {
        doneBox.hidden = true;
        form.hidden = false;
        form.reset();
        clearErrors();
        updateTotal();
        refreshSlots();
        form.scrollIntoView({ block: "center", behavior: "smooth" });
      });
    }
  }

  /* ================= اعرفي حجزك ================= */

  var STAFF_FALLBACK = {
    "do7a": "Doha", "doha": "Doha", "ضحى": "Doha",
    "omnia": "Omnia", "amnia": "Omnia", "أمنية": "Omnia",
    "gana": "Gana", "jana": "Gana", "جنى": "Gana",
    "rashel": "Rachel", "rachel": "Rachel", "راشيل": "Rachel",
    "fatma": "Fatma", "فاطمة": "Fatma",
    "hana": "Hana", "gehad": "Gehad"
  };

  function prettyStaff(raw) {
    var v = String(raw || "").trim();
    if (!v) return "";
    var map = cfg.staffNames || STAFF_FALLBACK;
    var key = v.toLowerCase().replace(/\s+/g, "");
    return map[key] || v;
  }

  function wireLookup() {
    var section = document.getElementById("lookup");
    if (!section) return;

    // القسم ده بيظهر بس لما الفورم يبقى متوصل بالشيت
    if (!cfg.bookingEndpoint) return;
    section.hidden = false;

    var formEl = document.getElementById("lookupForm");
    var input = document.getElementById("l-phone");
    var codeInput = document.getElementById("l-code");
    var status = document.getElementById("lookupStatus");
    var list = document.getElementById("lookupList");
    var button = formEl.querySelector("button");

    function render(bookings) {
      list.innerHTML = "";
      if (!bookings.length) {
        status.className = "form-status";
        status.textContent = "No booking with that code and number. Check the 6-character code and your number, or the slot may have been released.";
        return;
      }
      status.className = "form-status";
      status.textContent = "";

      bookings.forEach(function (b) {
        var li = document.createElement("li");
        li.className = "booking-item";

        var when = document.createElement("span");
        when.className = "bi-when";
        when.textContent = (b.date ? prettyDate(b.date) : "") + (b.time ? " · " + prettyTime(b.time) : "");

        var service = document.createElement("span");
        service.className = "bi-service";
        service.textContent = b.services || b.service || "";

        var staff = document.createElement("span");
        staff.className = "bi-staff";
        staff.textContent = prettyStaff(b.staff) ? "with " + prettyStaff(b.staff) : "Technician to be confirmed";

        li.appendChild(when);
        li.appendChild(service);
        li.appendChild(staff);

        if (b.payment) {
          var pay = document.createElement("span");
          pay.className = "bi-pay";
          pay.textContent = "Payment: " + b.payment + (b.total ? " · Total from EGP " + b.total : "");
          li.appendChild(pay);
        }

        if (b.status === "canceled") {
          li.classList.add("is-canceled");
          var flag = document.createElement("span");
          flag.className = "bi-cancel";
          flag.textContent = "This slot is no longer held. Message us and we will find you a new time.";
          li.appendChild(flag);
        }

        list.appendChild(li);
      });
    }

    formEl.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var errBox = document.querySelector('[data-error-for="lphone"]');
      var field = input.closest(".field");
      var phone = normalizePhone(input.value);
      var codeErr = document.querySelector('[data-error-for="lcode"]');
      var codeField = codeInput ? codeInput.closest(".field") : null;
      var code = (codeInput ? codeInput.value : "").trim().toUpperCase();

      if (errBox) errBox.textContent = "";
      if (field) field.classList.remove("has-error");
      if (codeErr) codeErr.textContent = "";
      if (codeField) codeField.classList.remove("has-error");

      var bad = false;
      if (!/^[A-Z0-9]{6}$/.test(code)) {
        if (codeErr) codeErr.textContent = "The code is 6 letters or digits, like K7M2QX";
        if (codeField) codeField.classList.add("has-error");
        bad = true;
      }
      if (!/^01[0125][0-9]{8}$/.test(phone)) {
        if (errBox) errBox.textContent = "Egyptian mobile number, 11 digits starting with 01";
        if (field) field.classList.add("has-error");
        bad = true;
      }
      if (bad) return;

      button.disabled = true;
      status.className = "form-status";
      status.textContent = "Searching…";
      list.innerHTML = "";

      fetch(endpointUrl("action=lookup&code=" + encodeURIComponent(code)
                        + "&phone=" + encodeURIComponent(phone)),
            { method: "GET", redirect: "follow" })
        .then(function (res) { return res.json(); })
        .then(function (out) {
          button.disabled = false;
          if (!out || !out.ok) throw new Error("lookup failed");
          render(out.bookings || []);
        })
        .catch(function () {
          button.disabled = false;
          status.className = "form-status is-error";
          status.textContent = "We cannot load your booking right now. Try again or message us on WhatsApp.";
        });
    });
  }

  /* ================= تفاصيل الشكل ================= */

  function setYear() {
    var el = document.getElementById("year");
    if (el) el.textContent = String(new Date().getFullYear());
  }

  function headerState() {
    var header = $(".site-header");
    if (!header) return;
    var onScroll = function () { header.classList.toggle("is-stuck", window.scrollY > 8); };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  function hideFabOverForm() {
    var fab = document.querySelector(".fab");
    var book = document.getElementById("book");
    if (!fab || !book || !("IntersectionObserver" in window)) return;
    new IntersectionObserver(function (entries) {
      fab.classList.toggle("is-hidden", entries[0].isIntersecting);
    }, { threshold: 0.25 }).observe(book);
  }

  function reveal() {
    var targets = $$(".card, .photo, .info-card, .section-head, .form-shell");
    if (!("IntersectionObserver" in window) || !targets.length) return;

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });

    targets.forEach(function (t) {
      t.classList.add("reveal");
      io.observe(t);
    });
  }

  /* ================= تشغيل ================= */

  function init() {
    wireWhatsApp();
    wireInstagram();
    fillConfigFields();
    applyDeposit();
  wireForm();
    wireLookup();
    loadServices();
    setYear();
    headerState();
    hideFabOverForm();
    reveal();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
