/* Home page: live UV hero + video placeholder. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };

  var square = $("uv-square");
  if (square) {
    window.LRP.getUV().then(function (d) {
      $("temp-value").textContent = d.temp + "°";
      $("uv-value").textContent = d.uv;
      $("uv-level").textContent = window.LRP.uvLevel(d.uv);
      $("uv-max").textContent = d.uvMax !== null ? "Today's max: " + d.uvMax : "";
      $("uv-sample").hidden = d.live;
      $("uv-time").textContent = d.live
        ? "now, " + new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Madrid", hour: "2-digit", minute: "2-digit" }).format(new Date())
        : "sample data";
      square.setAttribute("aria-label",
        "What you don't feel: UV index " + d.uv + ", " + window.LRP.uvLevel(d.uv) +
        (d.uvMax !== null ? ". Forecast max today: " + d.uvMax : "") +
        (d.live ? "" : ". Sample data"));
      square.dataset.state = d.live ? "live" : "sample";
      square.setAttribute("aria-busy", "false");
    });
  }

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
