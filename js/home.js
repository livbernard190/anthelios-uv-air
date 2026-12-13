/* Home page: UV forecast card + dermatologist video. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var L = window.LRP;

  /* ---------- UV forecast card ---------- */
  var card = $("uvw");
  if (card) {
    // The campaign moment: a spring Tuesday morning in Madrid, 13° and UV 6.
    var EXAMPLE = {
      temp: 13, uv: 6, code: 0, isDay: true,
      time: "Tuesday · 12:00",
      cond: "Sunny · feels mild",
      note: "Example: a typical spring Tuesday in Madrid, 13° and UV 6. You can't feel it. But it's there.",
      hours: [[8,0],[9,1],[10,3],[11,4],[12,6],[13,6],[14,6],[15,5],[16,4],[17,2],[18,1],[19,0]]
        .map(function (p) { return { h: p[0], uv: p[1] }; }),
      nowHour: 12
    };

    var ICONS = {
      sun: '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="9"/><path d="M24 4v6M24 38v6M4 24h6M38 24h6M9.9 9.9l4.2 4.2M33.9 33.9l4.2 4.2M9.9 38.1l4.2-4.2M33.9 14.1l4.2-4.2"/></svg>',
      part: '<svg viewBox="0 0 48 48"><circle cx="18" cy="18" r="7"/><path d="M18 4v4M4 18h4M8.1 8.1l2.8 2.8M27.9 8.1l-2.8 2.8"/><path class="fill" d="M16 40h20a7 7 0 0 0 0-14 10 10 0 0 0-19 3 5.5 5.5 0 0 0-1 11z"/></svg>',
      cloud: '<svg viewBox="0 0 48 48"><path class="fill" d="M13 38h22a8 8 0 0 0 0-16 11 11 0 0 0-21 3 6.5 6.5 0 0 0-1 13z"/></svg>',
      rain: '<svg viewBox="0 0 48 48"><path class="fill" d="M13 32h22a8 8 0 0 0 0-16 11 11 0 0 0-21 3 6.5 6.5 0 0 0-1 13z"/><path d="M17 37l-2 5M25 37l-2 5M33 37l-2 5"/></svg>',
      moon: '<svg viewBox="0 0 48 48"><path class="fill" d="M30 8a16 16 0 1 0 10 26A14 14 0 0 1 30 8z"/></svg>'
    };

    function sky(code, isDay) {
      if (code === null || code === undefined) return { icon: "sun", text: "" };
      if (!isDay) return { icon: "moon", text: "Clear night" };
      if (code === 0) return { icon: "sun", text: "Sunny" };
      if (code <= 2) return { icon: "part", text: "Partly cloudy" };
      if (code === 3 || code === 45 || code === 48) return { icon: "cloud", text: "Cloudy" };
      if (code >= 51) return { icon: "rain", text: "Rain" };
      return { icon: "cloud", text: "Cloudy" };
    }

    function feel(t) {
      if (t >= 30) return "feels hot";
      if (t >= 20) return "feels warm";
      if (t >= 10) return "feels mild";
      return "feels cold";
    }

    function levelClass(uv) {
      if (uv >= 11) return "x";
      if (uv >= 8) return "vh";
      if (uv >= 6) return "h";
      if (uv >= 3) return "m";
      return "l";
    }

    function madridHour() {
      return parseInt(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Madrid", hour: "2-digit", hour12: false }).format(new Date()), 10);
    }

    function render(d) {
      $("uvw-time").textContent = d.time;
      $("uvw-temp").textContent = d.temp + "°";
      var s = sky(d.code, d.isDay);
      $("uvw-icon").innerHTML = ICONS[s.icon];
      $("uvw-cond").textContent = d.cond || ((s.text ? s.text + " · " : "") + feel(d.temp));
      $("uvw-uv").textContent = d.uv;
      $("uvw-level").textContent = L.uvLevel(d.uv);
      $("uvw-uvbox").dataset.level = levelClass(d.uv);
      $("uvw-marker").style.left = (Math.min(d.uv, 11) / 11 * 100).toFixed(1) + "%";
      $("uvw-note").textContent = d.note;

      var ol = $("uvw-hours");
      ol.innerHTML = "";
      var peak = Math.max(6, Math.max.apply(null, d.hours.map(function (x) { return x.uv; })));
      d.hours.forEach(function (x) {
        var li = document.createElement("li");
        li.className = "uvw-hour lv-" + levelClass(x.uv) + (x.h === d.nowHour ? " is-now" : "");
        li.innerHTML =
          '<span class="uvw-hour-val">' + x.uv + '</span>' +
          '<span class="uvw-hour-bar"><span style="height:' + Math.max(6, Math.round(x.uv / peak * 100)) + '%"></span></span>' +
          '<span class="uvw-hour-h">' + (x.h === d.nowHour ? "Now" : x.h + "h") + '</span>';
        li.setAttribute("aria-label", (x.h === d.nowHour ? "Now" : x.h + ":00") + ", UV " + x.uv);
        ol.appendChild(li);
      });
    }

    var live = null;
    function show(mode) {
      card.dataset.mode = mode;
      card.querySelectorAll(".uvw-tab").forEach(function (b) {
        b.setAttribute("aria-pressed", String(b.dataset.mode === mode));
      });
      if (mode === "example") { render(EXAMPLE); return; }
      if (!live) { $("uvw-note").textContent = "Loading live data…"; return; }
      render(live);
    }

    card.querySelectorAll(".uvw-tab").forEach(function (b) {
      b.addEventListener("click", function () { show(b.dataset.mode); });
    });

    render(EXAMPLE);

    L.getUV().then(function (d) {
      if (!d.live) {
        live = Object.assign({}, EXAMPLE, { note: "Live data is unavailable right now, so this shows the example." });
      } else {
        var now = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Madrid", weekday: "long", hour: "2-digit", minute: "2-digit" }).format(new Date());
        live = {
          temp: d.temp, uv: d.uv, code: d.code, isDay: d.isDay,
          time: now.replace(" ", " · ").replace(",", ""),
          cond: null,
          note: "Live in Madrid right now" + (d.uvMax !== null ? ", with a UV peak of " + d.uvMax + " today." : "."),
          hours: d.hours.length ? d.hours : EXAMPLE.hours,
          nowHour: madridHour()
        };
      }
      if (card.dataset.mode === "live") render(live);
    });
  }

  /* ---------- Dermatologist video ---------- */
  var play = $("play-btn");
  var video = $("derm-video");
  var frame = $("video-frame");
  if (play && video && frame) {
    play.addEventListener("click", function () {
      frame.classList.add("is-playing");
      video.controls = true;
      var p = video.play();
      if (p && p.catch) p.catch(function () {});
      video.focus();
    });
    video.addEventListener("ended", function () {
      video.controls = false;
      video.currentTime = 0;
      video.load();
      frame.classList.remove("is-playing");
    });
  }
})();
