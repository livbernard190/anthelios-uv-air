/* Shared helpers for both pages: header menu, fade-ins, Madrid dates, live UV. */
(function () {
  "use strict";

  var TZ = "Europe/Madrid";

  /* ---------- Dates (always computed in Europe/Madrid) ---------- */

  // Today's calendar date in Madrid, as plain numbers {y, m (1-12), d}.
  function madridToday(now) {
    var parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit"
    }).formatToParts(now || new Date());
    var get = function (t) {
      for (var i = 0; i < parts.length; i++) if (parts[i].type === t) return parseInt(parts[i].value, 10);
      return NaN;
    };
    return { y: get("year"), m: get("month"), d: get("day") };
  }

  function daysInMonth(y, m) {
    // Day 0 of the next month = last day of month m (m is 1-based).
    return new Date(Date.UTC(y, m, 0)).getUTCDate();
  }

  // Calendar-month addition that clamps to the end of the target month
  // (30 November + 3 months → 28/29 February; 31 May + 3 → 31 August).
  function addMonths(date, n) {
    var total = (date.m - 1) + n;
    var y = date.y + Math.floor(total / 12);
    var m = ((total % 12) + 12) % 12 + 1;
    return { y: y, m: m, d: Math.min(date.d, daysInMonth(y, m)) };
  }

  // Use noon UTC so the calendar date never shifts when formatting.
  function toUTCNoon(date) { return new Date(Date.UTC(date.y, date.m - 1, date.d, 12)); }

  function formatLong(date) {
    // e.g. "Tuesday 12 December 2026"
    return new Intl.DateTimeFormat("en-GB", {
      timeZone: "UTC", weekday: "long", day: "numeric", month: "long", year: "numeric"
    }).format(toUTCNoon(date));
  }

  function formatParts(date) {
    var o = { timeZone: "UTC" };
    var d = toUTCNoon(date);
    var f = function (opts) { return new Intl.DateTimeFormat("en-GB", Object.assign({}, o, opts)).format(d); };
    return {
      weekday: f({ weekday: "long" }),
      dayMonth: f({ day: "numeric", month: "long" }),
      year: String(date.y)
    };
  }

  function monthName(date) {
    return new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", month: "long" }).format(toUTCNoon(date));
  }

  /* ---------- UV ---------- */

  var API = "https://api.open-meteo.com/v1/forecast?latitude=40.4168&longitude=-3.7038" +
    "&current=temperature_2m,uv_index,weather_code,is_day&hourly=uv_index,temperature_2m" +
    "&daily=uv_index_max&forecast_days=1&timezone=Europe%2FMadrid";

  var FALLBACK = { temp: 14, uv: 6, uvMax: null, live: false };

  function uvLevel(uv) {
    if (uv >= 11) return "Extreme";
    if (uv >= 8) return "Very high";
    if (uv >= 6) return "High";
    if (uv >= 3) return "Moderate";
    return "Low";
  }

  var uvPromise = null;
  function getUV() {
    if (uvPromise) return uvPromise;
    var ctrl = "AbortController" in window ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 7000);
    uvPromise = fetch(API, ctrl ? { signal: ctrl.signal } : undefined)
      .then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      })
      .then(function (data) {
        var cur = data && data.current;
        if (!cur || typeof cur.uv_index !== "number" || typeof cur.temperature_2m !== "number") {
          throw new Error("Incomplete response");
        }
        var max = data.daily && data.daily.uv_index_max && data.daily.uv_index_max[0];
        var hours = [];
        var hr = data.hourly || {};
        (hr.time || []).forEach(function (iso, i) {
          var h = parseInt(iso.slice(11, 13), 10);
          if (h >= 8 && h <= 19 && typeof hr.uv_index[i] === "number") {
            hours.push({ h: h, uv: Math.max(0, Math.round(hr.uv_index[i])) });
          }
        });
        return {
          temp: Math.round(cur.temperature_2m),
          uv: Math.max(0, Math.round(cur.uv_index)),
          uvMax: typeof max === "number" ? Math.max(0, Math.round(max)) : null,
          code: typeof cur.weather_code === "number" ? cur.weather_code : null,
          isDay: cur.is_day !== 0,
          hours: hours,
          live: true
        };
      })
      .catch(function () { return FALLBACK; })
      .then(function (res) { clearTimeout(timer); return res; });
    return uvPromise;
  }

  window.LRP = {
    madridToday: madridToday,
    addMonths: addMonths,
    formatLong: formatLong,
    formatParts: formatParts,
    monthName: monthName,
    getUV: getUV,
    uvLevel: uvLevel,
    reducedMotion: function () {
      return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    }
  };

  /* ---------- Layout: keep anchor offsets in sync with the fixed top ---------- */
  var top = document.querySelector(".site-top");
  function syncTop() {
    if (top) document.documentElement.style.setProperty("--top-h", top.offsetHeight + "px");
  }
  syncTop();
  if (top && "ResizeObserver" in window) new ResizeObserver(syncTop).observe(top);
  else window.addEventListener("resize", syncTop);

  /* ---------- Mobile menu ---------- */
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");
  if (toggle && nav) {
    var setOpen = function (open) {
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      nav.classList.toggle("is-open", open);
    };
    toggle.addEventListener("click", function () {
      setOpen(toggle.getAttribute("aria-expanded") !== "true");
    });
    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) setOpen(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
        setOpen(false);
        toggle.focus();
      }
    });
  }

  /* ---------- Subtle fade-ins ---------- */
  var reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !window.LRP.reducedMotion()) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add("is-visible");
          io.unobserve(en.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("is-visible"); });
  }
})();
