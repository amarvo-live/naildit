/* ==========================================================================
   Nail'd it — سكربت الصفحة
   ========================================================================== */
(function () {
  "use strict";

  var cfg = window.SALON || {};

  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun",
                "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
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

  // "2026-12-16" → "16 Dec 2026"
  function prettyDate(iso) {
    var p = String(iso).split("-");
    var d = new Date(parseInt(p[0], 10), parseInt(p[1], 10) - 1, parseInt(p[2], 10));
    return d.getDate() + " " + MONTHS[d.getMonth()] + " " + d.getFullYear();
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
      servicePicker, paymentPicker, totalRow, totalValue, totalDuration, totalNote, techSelect;

  // آخر حجز اتعمل في الصفحة دي — عشان نعلّم الميعاد في الجدول ونرجّع الفورم جاهز
  var lastBooked = null;
  var backTimer = null;

  var UNSURE = "Not sure yet";

  /* ================= الخدمات وطريقة الدفع ================= */

  function serviceChip(s) {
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
    return label;
  }

  function renderPickers() {

    if (servicePicker) {
      servicePicker.innerHTML = "";
      var coreList = [], restList = [];
      (cfg.services || []).forEach(function (s) {
        if (s.online === false) return;   // خدمات واتساب بس مش بتظهر في الفورم
        if (s.core) coreList.push(s); else restList.push(s);
      });
      coreList.forEach(function (s) { servicePicker.appendChild(serviceChip(s)); });
      if (restList.length) {
        var more = document.createElement("button");
        more.type = "button";
        more.className = "more-services";
        more.id = "moreServices";
        more.textContent = "More services and sets (" + restList.length + ")";
        var extra = document.createElement("div");
        extra.className = "service-extra";
        extra.id = "serviceExtra";
        extra.hidden = true;
        restList.forEach(function (s) { extra.appendChild(serviceChip(s)); });
        more.addEventListener("click", function () {
          extra.hidden = !extra.hidden;
          more.textContent = extra.hidden
            ? "More services and sets (" + restList.length + ")"
            : "Show fewer services";
        });
        servicePicker.appendChild(more);
        servicePicker.appendChild(extra);
      }
    }
    if (paymentPicker) {
      paymentPicker.innerHTML = "";
      var payOpts = (cfg.payments || []).slice();
      if (payOpts.indexOf("مش عارفة لسه") === -1) payOpts.push("مش عارفة لسه");
      payOpts.forEach(function (p) {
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
        var local = {};
        (cfg.services || []).forEach(function (s) { local[s.name] = s; });
        cfg.services = (cfg.services || []).slice();
        out.services.forEach(function (s) {
          if ((cfg.hiddenServices || []).indexOf(s.name) !== -1) return;
          var price = (s.price === null || s.price === undefined) ? null : Number(s.price);
          var min = Number(s.min) || 0;
          var online = s.online !== false;
          if (local[s.name] && local[s.name].noPrice) {
            // خدمات الديزاين بتفضل من غير سعر على الموقع مهما كان في الشيت
            local[s.name].price = null;
          } else if (local[s.name]) {
            local[s.name].price = price;
            local[s.name].min = min || local[s.name].min;
            local[s.name].online = online;
          } else {
            cfg.services.push({ name: s.name, price: price, min: min, online: online, group: "Care" });
          }
        });
        renderPickers();
        renderServiceGroups();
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
    card.appendChild(top);
    card.appendChild(price);
    if (s.includes) {
      var inc = document.createElement("p");
      inc.className = "card-line card-includes";
      inc.textContent = s.includes;
      card.appendChild(inc);
    }
    if (s.extra) {
      var ex = document.createElement("p");
      ex.className = "card-line card-extra";
      ex.textContent = s.extra;
      card.appendChild(ex);
    }
    var link = document.createElement("a");
    link.className = "card-link";
    card.appendChild(link);
    return card;
  }

  function priceText(s) {
    if (s.price != null) {
      var out = "From <strong>EGP " + s.price + "</strong>";
      if (s.colorOnly) out += ' <span class="color-only">WITH COLOR ONLY</span>';
      return out;
    }
    return "";   // الخدمات اللي فيها ديزاين بتتعرض من غير سعر
  }

  function renderServiceGroups() {
    var host = document.getElementById("servicesGroups");
    if (!host) return;
    host.innerHTML = "";
    var order = [];
    var groups = {};
    (cfg.services || []).forEach(function (s) {
      var g = s.group || "Services";
      if (!groups[g]) { groups[g] = []; order.push(g); }
      groups[g].push(s);
    });
    order.forEach(function (g) {
      var wrap = document.createElement("div");
      wrap.className = "group";
      var title = document.createElement("h3");
      title.className = "group-title";
      title.textContent = g;
      wrap.appendChild(title);
      var cards = document.createElement("div");
      cards.className = "cards";
      groups[g].forEach(function (s) {
        var card = buildCard(s);
        var priceEl = $(".price", card);
        var ptxt = priceText(s);
        if (ptxt) priceEl.innerHTML = ptxt; else priceEl.hidden = true;
        var link = $(".card-link", card);
        if (s.online === false) {
          link.setAttribute("data-wa", "");
          link.setAttribute("data-service", s.name);
          link.setAttribute("href", waLink(s.name));
          link.setAttribute("target", "_blank");
          link.setAttribute("rel", "noopener");
          link.textContent = "Book on WhatsApp";
        } else {
          link.setAttribute("href", "#book");
          link.setAttribute("data-service-pick", s.name);
          link.textContent = "Book " + s.name.toLowerCase();
        }
        cards.appendChild(card);
      });
      wrap.appendChild(cards);
      var groupNote = (cfg.groupNotes || {})[g];
      if (groupNote) {
        var noteEl = document.createElement("p");
        noteEl.className = "note group-note";
        noteEl.textContent = groupNote;
        wrap.appendChild(noteEl);
      }
      host.appendChild(wrap);
    });
  }

  function selectedPayment() {
    var el = paymentPicker ? $('input[name="payment"]:checked', paymentPicker) : null;
    return el ? el.value : "";
  }

  function selectedServices() {
    if (!servicePicker) return [];
    return $$('input[name="services"]:checked', servicePicker).map(function (i) { return i.value; });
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
  function depositChosen() {
    var box = document.getElementById("f-deposit");
    return !!(box && box.checked);
  }

  function syncDepositBox() {
    var box = document.getElementById("depositBox");
    if (box) box.hidden = !depositChosen();
    syncDepositAmount();
  }

  // خانة مبلغ الديبوزيت: من 0 لحد إجمالي الحجز
  function depositAmountInput() {
    return document.getElementById("f-deposit-amount");
  }

  function bookingTotal() {
    var t = servicesTotal(selectedServices());
    return Number(t.sum) || 0;
  }

  function depositAmountValue() {
    var el = depositAmountInput();
    var raw = el ? String(el.value).replace(/[^0-9.]/g, "") : "";
    var v = raw === "" ? 0 : Math.round(Number(raw));
    if (!isFinite(v) || v < 0) v = 0;
    return v;
  }

  // بيظبط الحد الأقصى والخانات المكتوبة بالمبلغ اللي العميلة كتبته
  function syncDepositAmount() {
    var el = depositAmountInput();
    var total = bookingTotal();
    var v = depositAmountValue();
    if (el) {
      if (total > 0) el.setAttribute("max", String(total));
      else el.removeAttribute("max");
      if (total > 0 && v > total) {
        v = total;
        el.value = String(total);
      }
    }
    ["#depositAmount", "#depositAmountChoice", "#depositAmount2"].forEach(function (sel) {
      var node = document.querySelector(sel);
      if (node) node.textContent = String(v);
    });
    var hint = document.querySelector('[data-error-for="deposit"]');
    if (hint) {
      if (total > 0 && depositAmountValue() > total) {
        hint.textContent = "Deposit can't be more than the booking total (EGP " + total + ")";
      } else if (hint.textContent && hint.textContent.indexOf("Deposit can't") === 0) {
        hint.textContent = "";
      }
    }
  }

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
    var amountEl = depositAmountInput();
    if (amountEl && !amountEl.value) amountEl.value = String(d.amount);
    var pairs = [
      ["#depositAmount", d.amount], ["#depositAmountChoice", d.amount], ["#doneDepositAmount", d.amount],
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
    syncDepositAmount();
    if (totalNote) {
      var parts = [];
      if (hasDesign) parts.push("Design is priced by the design.");
      parts.push("Starting price \u2014 the final price is confirmed at the studio.");
      totalNote.textContent = parts.join(" ");
      totalNote.hidden = false;
    }
    totalRow.hidden = false;
  }

  function endpointUrl(params) {
    var base = cfg.bookingEndpoint || "";
    if (!base) return "";
    return base + (base.indexOf("?") === -1 ? "?" : "&") + params;
  }

  // البنات المتاحين في اليوم (والمشغولة في الميعاد المختار بتتعلم)
  function refreshTech() {
    if (!techSelect) return;
    var prev = techSelect.value;
    var date = dateInput ? dateInput.value : "";
    var time = timeSelect ? timeSelect.value : "";

    function fill(list, busy) {
      techSelect.innerHTML = "";
      var any = document.createElement("option");
      any.value = "";
      any.textContent = "Any \u2014 \u0623\u064a \u062d\u062f";
      techSelect.appendChild(any);
      (list || []).forEach(function (name) {
        var busyNow = (busy || []).indexOf(String(name).toLowerCase()) !== -1;
        var o = document.createElement("option");
        o.value = name;
        o.textContent = prettyStaff(name) + (busyNow ? " \u2014 busy" : "");
        o.disabled = busyNow;
        techSelect.appendChild(o);
      });
      var chosenBusy = false;
      var chosenGone = false;
      if (prev) {
        var found = false;
        for (var i = 0; i < techSelect.options.length; i++) {
          if (techSelect.options[i].value !== prev) continue;
          found = true;
          if (techSelect.options[i].disabled) {
            chosenBusy = true;
            techSelect.options[i].disabled = false;
            techSelect.options[i].textContent = prettyStaff(prev) + " \u2014 \u0645\u0634 \u0641\u0627\u0636\u064a\u0629 \u0641\u064a \u0627\u0644\u0645\u064a\u0639\u0627\u062f \u062f\u0647";
          }
          break;
        }
        if (!found) {
          chosenGone = true;
          var oKeep = document.createElement("option");
          oKeep.value = prev;
          oKeep.textContent = prettyStaff(prev) + " \u2014 \u0645\u0634 \u0645\u062a\u0627\u062d\u0629 \u0641\u064a \u0627\u0644\u064a\u0648\u0645 \u062f\u0647";
          techSelect.appendChild(oKeep);
        }
        techSelect.value = prev;
      }
      techNote(chosenBusy, chosenGone);
    }

    // ملاحظة تحت اختيار البنت — من غير ما نغيّر اختيار العميلة
    function techNote(busy, gone) {
      if (!techSelect) return;
      var box = document.getElementById("techNote");
      if (!box) {
        box = document.createElement("p");
        box.id = "techNote";
        box.style.color = "#B23B2E";
        box.style.fontSize = "13px";
        box.style.margin = "6px 0 0";
        techSelect.parentNode.appendChild(box);
      }
      if (busy) {
        box.textContent = "\u0627\u0644\u0628\u0646\u062a \u0627\u0644\u0644\u064a \u0627\u062e\u062a\u0631\u062a\u0647\u0627 \u0645\u0634 \u0641\u0627\u0636\u064a\u0629 \u0641\u064a \u0627\u0644\u0645\u064a\u0639\u0627\u062f \u062f\u0647 \u2014 \u0627\u062e\u062a\u0627\u0631 \u0645\u064a\u0639\u0627\u062f \u062a\u0627\u0646\u064a \u0645\u0646 \u0627\u0644\u0645\u0648\u0627\u0639\u064a\u062f \u0627\u0644\u0641\u0627\u0636\u064a\u0629 \u0641\u0648\u0642\u060c \u0623\u0648 \u0627\u062e\u062a\u0627\u0631\u064a \u0628\u0646\u062a \u062a\u0627\u0646\u064a\u0629.";
        box.style.display = "";
      } else if (gone) {
        box.textContent = "\u0627\u0644\u0628\u0646\u062a \u0627\u0644\u0644\u064a \u0627\u062e\u062a\u0631\u062a\u0647\u0627 \u0645\u0634 \u0645\u062a\u0627\u062d\u0629 \u0641\u064a \u0627\u0644\u064a\u0648\u0645 \u062f\u0647 \u2014 \u0627\u062e\u062a\u0627\u0631\u064a \u0628\u0646\u062a \u062a\u0627\u0646\u064a\u0629 \u0623\u0648 \u064a\u0648\u0645 \u062a\u0627\u0646\u064a.";
        box.style.display = "";
      } else {
        box.textContent = "";
        box.style.display = "none";
      }
    }

    if (!cfg.bookingEndpoint || !date) { fill([], []); return; }

    fetch(endpointUrl("action=staff&date=" + encodeURIComponent(date)
                      + (time ? "&time=" + encodeURIComponent(time) : "")
                      + "&_=" + Date.now()),
          { method: "GET", redirect: "follow", cache: "no-store" })
      .then(function (res) { return res.json(); })
      .then(function (out) {
        if (!out || !out.ok) throw new Error("staff");
        fill(out.staff || [], out.busy || []);
      })
      .catch(function () { fill([], []); });
  }

  // المواعيد: من الشيت لو الفورم متوصل، وإلا من الإعدادات
  function timeHint(text) {
    var box = $("#timeChips");
    if (!box) return;
    box.innerHTML = "";
    if (!text) return;
    var p = document.createElement("p");
    p.className = "time-hint";
    p.textContent = text;
    box.appendChild(p);
  }

  function pickTime(t, btn) {
    if (timeSelect) timeSelect.value = t;
    var box = $("#timeChips");
    if (box) {
      $$(".time-chip", box).forEach(function (x) { x.classList.remove("is-on"); });
    }
    if (btn) btn.classList.add("is-on");
    refreshTech();
  }

  function renderTimes(list, keepVal) {
    var box = $("#timeChips");
    if (!box) return;
    var prev = (keepVal === undefined || keepVal === null)
      ? (timeSelect ? timeSelect.value : "")
      : keepVal;
    var keep = false;
    box.innerHTML = "";
    var date = dateInput ? dateInput.value : "";
    list.forEach(function (t) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "time-chip";
      b.setAttribute("data-time", t);
      b.textContent = prettyTime(t);
      if (lastBooked && lastBooked.date === date && lastBooked.time === t) {
        b.textContent = prettyTime(t) + " \u2014 booked";
        b.disabled = true;
      }
      if (t === prev) { b.classList.add("is-on"); keep = true; }
      b.addEventListener("click", function () { pickTime(t, b); });
      box.appendChild(b);
    });
    if (timeSelect) timeSelect.value = keep ? prev : "";
  }

  function refreshSlots() {
    if (!dateInput) return;
    var services = selectedServices();
    var date = dateInput.value;
    var prevTime = timeSelect ? timeSelect.value : "";

    if (!cfg.bookingEndpoint) {
      if (timeSelect) timeSelect.value = "";
      buildSlots(prevTime);
      return;
    }

    if (!date) {
      if (timeSelect) timeSelect.value = "";
      timeHint("Pick a day first");
      return;
    }

    if (timeSelect) timeSelect.value = "";
    timeHint("Looking for times\u2026");

    fetch(endpointUrl("action=slots&date=" + encodeURIComponent(date)
                      + "&services=" + encodeURIComponent(services.join(","))
                      + "&tech=" + encodeURIComponent(techSelect ? techSelect.value : "")
                      + "&_=" + Date.now()),
          { method: "GET", redirect: "follow", cache: "no-store" })
      .then(function (res) { return res.json(); })
      .then(function (out) {
        if (!out || !out.ok) throw new Error("slots");
        var slots = out.slots || [];
        if (!slots.length) {
          timeHint("No free times that day, try another day");
          refreshTech();
          return;
        }
        renderTimes(slots, prevTime);
        refreshTech();
      })
      .catch(function () {
        // لو الشيت مش راضي يرد، منقفلش الفورم: المواعيد الثابتة وبس
        buildSlots(prevTime);
        refreshTech();
      });
  }

  function buildSlots(keepVal) {
    var s = cfg.slots || {};
    var list = [];
    if (s.times && s.times.length) {
      list = s.times.slice();
    } else {
      var start = s.start || 13, end = s.end || 19, step = s.step || 90;
      for (var mins = start * 60; mins <= end * 60; mins += step) {
        list.push(pad(Math.floor(mins / 60)) + ":" + pad(mins % 60));
      }
    }
    renderTimes(list, keepVal);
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

    if (data.deposit && Number(data.deposit) > 0 && data.total && Number(data.deposit) > Number(data.total)) {
      setError("deposit", "Deposit can't be more than the booking total (EGP " + data.total + ")");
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

  // ---- مصدر الزيارة (كامبين/إعلان) ----
  // بنقرا utm_source/utm_medium/utm_campaign/fbclid من اللينك وبنحفظهم، فيفضلوا
  // مع الزيارة لحد ما العميلة تحجز حتى لو عملت refresh أو رجعت تاني.
  function readSource() {
    var found = {};
    try {
      var q = new URLSearchParams(location.search || "");
      ["utm_source", "utm_medium", "utm_campaign", "fbclid"].forEach(function (k) {
        var v = q.get(k);
        if (v) found[k] = String(v).slice(0, 80);
      });
    } catch (e) {}
    var saved = {};
    try { saved = JSON.parse(localStorage.getItem("naildit_src") || "{}") || {}; } catch (e2) { saved = {}; }
    for (var k2 in found) saved[k2] = found[k2];
    try { if (Object.keys(saved).length) localStorage.setItem("naildit_src", JSON.stringify(saved)); } catch (e3) {}
    return saved;
  }
  var SRC = readSource();

  function postBooking(data) {
    return fetch(cfg.bookingEndpoint, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(data),
      redirect: "follow"
    }).then(function (res) { return res.json(); });
  }

  // الإرسال كـbeacon (GET على Web App) — مش بيتلغي لما الصفحة تتنقل أو تفتح واتساب
  function bookUrl(data, base) {
    var qs = "action=book"
      + "&code=" + encodeURIComponent(data.code || "")
      + "&name=" + encodeURIComponent(data.name || "")
      + "&phone=" + encodeURIComponent(data.phone || "")
      + "&services=" + encodeURIComponent((data.services || []).join(","))
      + "&total=" + encodeURIComponent(data.total || 0)
      + "&deposit=" + encodeURIComponent(data.deposit || 0)
      + "&payment=" + encodeURIComponent(data.payment || "")
      + "&day=" + encodeURIComponent(data.date || "")
      + "&time=" + encodeURIComponent(data.time || "")
      + "&usrc=" + encodeURIComponent((data.src || {}).utm_source || "")
      + "&umed=" + encodeURIComponent((data.src || {}).utm_medium || "")
      + "&ucmp=" + encodeURIComponent((data.src || {}).utm_campaign || "")
      + "&fbclid=" + encodeURIComponent((data.src || {}).fbclid || "")
      + "&hp=";
    var b = base || cfg.bookingEndpoint || "";
    return b + (b.indexOf("?") === -1 ? "?" : "&") + qs;
  }

  function pingUrl(url) {
    try { if (navigator.sendBeacon) navigator.sendBeacon(url); } catch (e) {}
    try { var img = new Image(); img.src = url + "&r=" + Math.random(); } catch (e2) {}
  }

  // بنبعت للـWorker، ولو مش قابل للوصول بنبعت للـApps Script مباشرة كخطة بديلة.
  // السيرفر بيمنع التكرار بنفس الكود، فمهما اتبعت مرتين الصف واحد.
  function bookBeacon(data) {
    pingUrl(bookUrl(data));
    if (cfg.bookingFallback) pingUrl(bookUrl(data, cfg.bookingFallback));
    return true;
  }

  function rememberError(msg) {
    try { localStorage.setItem("naildit_last_error", new Date().toISOString() + " | " + msg); } catch (e) {}
  }

  // لو الإرسال فشل، الحجز بيفضل محفوظ هنا ويتعاد إرساله أول ما الصفحة تفتح تاني
  function savePending(data) {
    try { localStorage.setItem("naildit_pending", JSON.stringify(data)); } catch (e) {}
  }
  function clearPending() {
    try { localStorage.removeItem("naildit_pending"); } catch (e) {}
  }
  function flushPending() {
    var raw = null;
    try { raw = localStorage.getItem("naildit_pending"); } catch (e) { return; }
    if (!raw) return;
    var d = null;
    try { d = JSON.parse(raw); } catch (e2) { return; }
    if (!d || !d.code || !d.phone) { clearPending(); return; }
    bookBeacon(d);
    wait(2000).then(function () { return checkStatus(d); }).then(function (found) { if (found) clearPending(); });
  }

  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  function statusUrl(base, data) {
    var b = base || cfg.bookingEndpoint || "";
    return b + (b.indexOf("?") === -1 ? "?" : "&")
      + "action=status&code=" + encodeURIComponent(data.code)
      + "&phone=" + encodeURIComponent(data.phone);
  }

  function checkStatus(data) {
    return fetch(statusUrl(cfg.bookingEndpoint, data), { cache: "no-store" })
      .then(function (r) { return r.json(); })
      .then(function (out) {
        if (out && out.ok && out.found) return true;
        if (!cfg.bookingFallback) return false;
        return fetch(statusUrl(cfg.bookingFallback, data), { cache: "no-store" })
          .then(function (r2) { return r2.json(); })
          .then(function (o2) { return !!(o2 && o2.ok && o2.found); })
          .catch(function () { return false; });
      })
      .catch(function () {
        if (!cfg.bookingFallback) return false;
        return fetch(statusUrl(cfg.bookingFallback, data), { cache: "no-store" })
          .then(function (r3) { return r3.json(); })
          .then(function (o3) { return !!(o3 && o3.ok && o3.found); })
          .catch(function () { return false; });
      });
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
    if (!data.deposit || Number(data.deposit) <= 0) {
      lines.push("Deposit: none");
      return lines;
    }
    var paidAll = !!(data.total && Number(data.deposit) >= Number(data.total));
    lines.push("Deposit: EGP " + Number(data.deposit) + " - InstaPay " + dep.instapay
      + " / Vodafone Cash " + dep.vodafone + " (name " + dep.name + ")");
    if (paidAll) {
      lines.push("The deposit covers the full amount, so the booking is confirmed.");
    } else {
      lines.push("Your slot is held for now. It's confirmed as soon as the EGP " + Number(data.deposit)
        + " deposit arrives — if it doesn't, we'll release the slot to other clients.");
    }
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
    var doneDep = document.getElementById("doneDeposit");
    var wantsDeposit = !!(data.deposit && Number(data.deposit) > 0);
    var paidInFullEarly = !!(data.total && Number(data.deposit) >= Number(data.total));
    if (doneDep) doneDep.hidden = !wantsDeposit;
    var doneText = document.getElementById("doneText");
    if (doneText) {
      doneText.textContent = wantsDeposit
        ? (paidInFullEarly ? "Your booking is confirmed and paid in full. See you then."
                           : "Your time is held for you. Send the deposit to confirm it.")
        : "Your booking is confirmed. You can pay at the studio.";
    }
    var paidInFull = !!(data.total && Number(data.deposit) >= Number(data.total));
    if (wantsDeposit) {
      rows.push(["Deposit", "EGP " + Number(data.deposit) + " (" + dep.name + ")"]);
      rows.push(["Status", paidInFull ? "Confirmed - paid in full" : "Pending deposit"]);
    } else {
      rows.push(["Status", "Confirmed"]);
    }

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
        rememberError("booking not confirmed: " + (data && data.code));
        note.textContent = "Your booking is not saved in our system yet \u2014 WhatsApp just opened with your code, time and services. Send it and we will add the booking and hold the slot for you.";
      } else if (cfg.bookingEndpoint) {
        note.hidden = false;
      }
    }

    form.hidden = true;
    doneBox.hidden = false;
    doneBox.scrollIntoView({ block: "center", behavior: "smooth" });
  }

  // سكرين تحويل الديبوزيت: بنصغّر الصورة في المتصفح ونبعتها للـApps Script،
  // والسكربت بيرفعها على Drive ويحط اللينك في عمود «Deposit screenshot» في الشيت.
  var shotPromise = null;

  function compressImage(file, maxSide, quality) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        try {
          var w = img.naturalWidth || img.width;
          var h = img.naturalHeight || img.height;
          var scale = Math.min(1, maxSide / Math.max(w, h));
          var cw = Math.max(1, Math.round(w * scale));
          var ch = Math.max(1, Math.round(h * scale));
          var c = document.createElement("canvas");
          c.width = cw; c.height = ch;
          c.getContext("2d").drawImage(img, 0, 0, cw, ch);
          URL.revokeObjectURL(url);
          var data = c.toDataURL("image/jpeg", quality || 0.72);
          resolve({ mime: "image/jpeg", data: (data.split(",")[1] || "") });
        } catch (e) { reject(e); }
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error("image")); };
      img.src = url;
    });
  }

  function depositShotUpload(code, shot) {
    var base = cfg.bookingFallback || cfg.bookingEndpoint;
    if (!base || !shot || !shot.data) return Promise.resolve(false);
    function once() {
      return fetch(base, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ action: "deposit", code: code, image: shot.data, mime: shot.mime })
      }).then(function (r) { return r.text(); }).then(function (t) {
        try { return JSON.parse(t).ok === true; } catch (e) { return false; }
      }).catch(function () { return false; });
    }
    // الصف ممكن ميكونش اتكتب لسه، فبنحاول تاني بعد ثانيتين وخمسة
    return once().then(function (ok) {
      if (ok) return true;
      return wait(2500).then(once).then(function (ok2) {
        if (ok2) return true;
        return wait(5000).then(once);
      });
    });
  }

  function shotFile() {
    var input = document.getElementById("f-shot");
    if (!input || !input.files || !input.files.length) return null;
    return input.files[0] || null;
  }

  function syncShotPreview() {
    var input = document.getElementById("f-shot");
    var preview = document.getElementById("shotPreview");
    var file = shotFile();
    if (!input || !preview) return;
    if (preview._url) { try { URL.revokeObjectURL(preview._url); } catch (e) {} preview._url = null; }
    if (!file) { preview.hidden = true; preview.removeAttribute("src"); return; }
    preview._url = URL.createObjectURL(file);
    preview.src = preview._url;
    preview.hidden = false;
  }

  // Meta Pixel: Lead مرة واحدة لكل حجز اتأكد إنه اتسجل في الشيت
  function trackLeadOnce(data) {
    if (!data || data._leadSent) return;
    data._leadSent = true;
    if (typeof window.fbq !== "function") return;
    var value = Number(data.total) || 0;
    var params = { currency: "EGP" };
    if (value > 0) params.value = value;
    var opts = {};
    if (data.code) { params.content_name = "Booking"; opts.eventID = "lead-" + data.code; }
    try { window.fbq("track", "Lead", params, opts); } catch (e) {}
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
      showDone(data);
      return;
    }

    if (!data.code) data.code = newCode();

    statusEl.className = "form-status";
    statusEl.textContent = "";
    if (label) label.textContent = "Saving your booking\u2026";
    button.disabled = true;

    savePending(data);
    bookBeacon(data);

    function finish(verified) {
      if (verified) clearPending();
      if (verified) trackLeadOnce(data);
      if (verified) {
        Promise.resolve(shotPromise).then(function (shot) {
          if (!shot || !data.code) return;
          depositShotUpload(data.code, shot).then(function (ok) {
            var note = document.querySelector("#doneDeposit .deposit-note");
            if (ok && note) note.textContent = "Screenshot received. We'll confirm your booking on WhatsApp.";
          });
        }).catch(function () {});
      }
      lastBooked = { date: data.date, time: data.time, code: data.code || "" };
      showDone(data, verified ? {} : { unverified: true });
      working(false);
      // الجدول يتقرا من الشيت من جديد على طول، من غير كاش
      refreshSlots();
      if (verified) {
        if (backTimer) clearTimeout(backTimer);
        backTimer = setTimeout(returnToForm, 3000);
      }
    }

    wait(1800)
      .then(function () { return checkStatus(data); })
      .then(function (found) {
        if (found) { finish(true); return true; }
        bookBeacon(data);
        return wait(2000).then(function () { return checkStatus(data); }).then(function (f2) {
          finish(!!f2);
          return true;
        });
      })
      .catch(function () {
        bookBeacon(data);
        wait(2000).then(function () { return checkStatus(data); }).then(function (f3) { finish(!!f3); });
      });
  }

  // بعد الحجز: الفورم يرجع جاهز لحجز جديد، والجدول محدّث والميعاد اللي اتحجز معلّم
  function returnToForm() {
    if (!form || !doneBox) return;
    if (backTimer) { clearTimeout(backTimer); backTimer = null; }
    doneBox.hidden = true;
    form.hidden = false;
    form.reset();
    var depReset = depositAmountInput();
    if (depReset) depReset.value = String(depositData().amount);
    syncDepositAmount();
    shotPromise = null;
    syncShotPreview();
    clearErrors();
    renderPickers();
    if (lastBooked) {
      if (dateInput) dateInput.value = lastBooked.date;
      var banner = document.getElementById("formBanner");
      if (banner) {
        banner.textContent = "Booking confirmed"
          + (lastBooked.code ? " \u00b7 code " + lastBooked.code : "")
          + " \u00b7 " + prettyDate(lastBooked.date) + " at " + prettyTime(lastBooked.time)
          + ". That time is marked as booked below \u2014 pick your next booking.";
        banner.hidden = false;
      }
    }
    updateTotal();
    refreshSlots();
    form.scrollIntoView({ block: "center", behavior: "smooth" });
  }

  function wireForm() {
    form = $("#bookingForm");
    if (!form) return;

    doneBox = $("#bookDone");
    statusEl = $(".form-status", form);
    timeSelect = $("#f-time");
    dateInput = $("#f-date");
    techSelect = $("#f-tech");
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
    syncDepositBox();
    var depBox = document.getElementById("f-deposit");
    if (depBox) depBox.addEventListener("change", syncDepositBox);
    var depAmount = depositAmountInput();
    if (depAmount) depAmount.addEventListener("input", syncDepositAmount);
    var shotInput = document.getElementById("f-shot");
    if (shotInput) shotInput.addEventListener("change", syncShotPreview);

    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      clearErrors();

      var bannerEl = document.getElementById("formBanner");
      if (bannerEl) bannerEl.hidden = true;
      var services = selectedServices();
      var data = {
        name: (nameInput.value || "").trim().replace(/\s+/g, " "),
        phone: normalizePhone(phoneInput.value),
        services: services,
        total: servicesTotal(services).sum,
        deposit: depositChosen() ? depositAmountValue() : 0,
        date: dateInput.value,
        time: timeSelect.value,
        tech: techSelect ? techSelect.value : "",
        payment: selectedPayment(),
        hp: (document.getElementById("f-hp") || {}).value || "",
        source: "website",
        src: SRC
      };

      if (!validate(data)) {
        var firstErr = $(".field.has-error input, .field.has-error select");
        if (firstErr) firstErr.focus();
        return;
      }

      var file = depositChosen() ? shotFile() : null;
      shotPromise = file ? compressImage(file, 1400, 0.72).catch(function () { return null; })
                         : Promise.resolve(null);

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
    if (timeSelect) timeSelect.addEventListener("change", refreshTech);
    if (techSelect) techSelect.addEventListener("change", refreshSlots);

    var again = $("#doneAgain");
    if (again) {
      again.addEventListener("click", returnToForm);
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
        status.textContent = "No booking with that code and number. Check the booking code and your number, or the slot may have been released.";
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

        if (b.payment || b.total) {
          var pay = document.createElement("span");
          pay.className = "bi-pay";
          pay.textContent = (b.payment ? "Payment: " + b.payment : "") + (b.payment && b.total ? " · " : "") + (b.total ? "Total from EGP " + b.total : "");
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
        if (codeErr) codeErr.textContent = "The code looks like AO1000";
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
    function safeInit(fn) { try { fn(); } catch (e) {} }
    safeInit(wireWhatsApp);
    safeInit(wireInstagram);
    safeInit(fillConfigFields);
    safeInit(renderServiceGroups);
    safeInit(applyDeposit);
    safeInit(flushPending);
    safeInit(wireForm);
    safeInit(wireLookup);
    safeInit(loadServices);
    safeInit(setYear);
    safeInit(headerState);
    safeInit(hideFabOverForm);
    safeInit(reveal);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();


