/* /postal — three-step flow: write → send → see you soon.
   Nothing is stored or sent: all values live only in the page while it is open. */
(function () {
  "use strict";
  var L = window.LRP;
  var $ = function (id) { return document.getElementById(id); };

  var DEFAULT_MSG = "Dear future me,\n";
  var MAX = 240;

  var flow = $("flow");
  var head = $("postal-head");
  var compose = $("compose");
  var steps = $("steps").querySelectorAll("li");
  var postcard = $("postcard");
  var front = $("pc-front");
  var back = $("pc-back");
  var flipBtn = $("flip-btn");
  var flipStatus = $("flip-status");

  var msg = $("msg");
  var msgCount = $("msg-count");
  var msgCountN = $("msg-count-n");
  var msgError = $("msg-error");
  var nameInput = $("name");
  var pcMsg = $("pc-msg");
  var pcSign = $("pc-sign");

  var formWrite = $("form-write");
  var formSend = $("form-send");
  var email = $("email");
  var emailError = $("email-error");
  var consent = $("consent");
  var consentError = $("consent-error");
  var done = $("done");

  /* ---------- Dates ---------- */
  var today = L.madridToday();
  // Every postcard arrives on the first Tuesday of the coming November:
  // "Nos vemos en noviembre", when the sun feels gone but the UV is still there.
  function firstTuesdayOfNovember(t) {
    var y = t.m < 11 ? t.y : t.y + 1;
    var dow = new Date(Date.UTC(y, 10, 1)).getUTCDay(); // 0 = Sunday, 2 = Tuesday
    return { y: y, m: 11, d: 1 + ((2 - dow + 7) % 7) };
  }
  var delivery = firstTuesdayOfNovember(today);
  var tp = L.formatParts(today);
  $("pm-weekday").textContent = tp.weekday + ",";
  $("pm-daymonth").textContent = tp.dayMonth;
  $("pm-year").textContent = tp.year;
  $("pc-postmark").setAttribute("title", "Postmark: " + L.formatLong(today));
  $("delivery-date").textContent = L.formatLong(delivery);
  $("delivery-month").textContent = L.monthName(delivery);
  $("mock-date").textContent = L.formatLong(delivery);
  $("mock-subject").textContent = "A postcard from a Tuesday in " + L.monthName(today);

  L.getUV().then(function (d) {
    $("mock-uv").textContent = d.uv + (d.live ? "" : " (sample data)");
  });

  /* ---------- Flip ---------- */
  var autoFlipped = false;
  function setFlipped(on) {
    postcard.classList.toggle("is-flipped", on);
    front.setAttribute("aria-hidden", String(on));
    back.setAttribute("aria-hidden", String(!on));
    flipStatus.textContent = on ? "Showing the back of the postcard." : "Showing the front of the postcard.";
    if (on) requestAnimationFrame(fitMessage);
  }
  flipBtn.addEventListener("click", function () {
    autoFlipped = true;
    setFlipped(!postcard.classList.contains("is-flipped"));
  });

  /* ---------- Live message on the card ---------- */
  function fitMessage() {
    pcMsg.style.fontSize = "";
    if (!pcMsg.clientHeight) return;
    var size = parseFloat(getComputedStyle(pcMsg).fontSize);
    var min = size * 0.55;
    var guard = 60;
    while (pcMsg.scrollHeight > pcMsg.clientHeight + 1 && size > min && guard--) {
      size -= 0.5;
      pcMsg.style.fontSize = size + "px";
    }
  }

  function render() {
    var v = msg.value;
    var shown = v.replace(/\s+$/, "");
    pcMsg.textContent = shown || "Dear future me,";
    pcMsg.classList.toggle("is-empty", !shown);

    var n = v.length;
    msgCountN.textContent = n;
    msgCount.classList.toggle("is-near", n >= MAX - 20);

    var name = nameInput.value.trim();
    pcSign.textContent = name || "your signature";
    pcSign.classList.toggle("is-empty", !name);

    fitMessage();
  }

  function onType() {
    if (!autoFlipped && !postcard.classList.contains("is-flipped")) {
      autoFlipped = true;
      setFlipped(true);
    }
    if (msgError.textContent) setError(msg, msgError, "");
    render();
  }

  msg.addEventListener("input", onType);
  nameInput.addEventListener("input", onType);

  document.querySelectorAll(".chip").forEach(function (chip) {
    chip.addEventListener("click", function () {
      var starter = chip.getAttribute("data-insert").replace(/…$/, "") + " ";
      var v = msg.value;
      var sep = v === "" || /\n$/.test(v) ? "" : "\n";
      var room = MAX - v.length - sep.length;
      if (room <= 0) { msg.focus(); return; }
      msg.value = v + sep + starter.slice(0, room);
      msg.focus();
      var end = msg.value.length;
      msg.setSelectionRange(end, end);
      onType();
    });
  });

  if ("ResizeObserver" in window) new ResizeObserver(fitMessage).observe(postcard);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitMessage);

  /* ---------- Validation helpers ---------- */
  function setError(input, el, text) {
    el.textContent = text;
    if (text) input.setAttribute("aria-invalid", "true");
    else input.removeAttribute("aria-invalid");
  }

  /* ---------- Steps ---------- */
  function goTo(step) {
    flow.dataset.step = String(step);
    steps.forEach(function (li, i) {
      var n = i + 1;
      if (n === step) li.setAttribute("aria-current", "step");
      else li.removeAttribute("aria-current");
      li.classList.toggle("is-done", n < step);
    });

    var isDone = step === 3;
    head.hidden = isDone;
    compose.hidden = isDone;
    formWrite.hidden = step !== 1;
    formSend.hidden = step !== 2;
    done.hidden = !isDone;

    var panel = step === 1 ? formWrite : step === 2 ? formSend : done;
    panel.classList.remove("step-enter");
    void panel.offsetWidth;
    panel.classList.add("step-enter");

    var target = step === 1 ? head : panel;
    var y = target.getBoundingClientRect().top + window.pageYOffset -
      (parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--top-h")) || 0) - 76;
    window.scrollTo({ top: Math.max(0, y), behavior: L.reducedMotion() ? "auto" : "smooth" });

    var title = $("title-" + step);
    if (title) title.focus({ preventScroll: true });
    if (step !== 3) requestAnimationFrame(fitMessage);
  }

  formWrite.addEventListener("submit", function (e) {
    e.preventDefault();
    var body = msg.value.trim();
    if (!body || body === DEFAULT_MSG.trim()) {
      setError(msg, msgError, "Write a few words to your future self.");
      msg.focus();
      return;
    }
    setError(msg, msgError, "");
    goTo(2);
  });

  $("back-btn").addEventListener("click", function () { goTo(1); });

  email.addEventListener("input", function () { if (emailError.textContent) setError(email, emailError, ""); });
  consent.addEventListener("change", function () { if (consent.checked) setError(consent, consentError, ""); });

  formSend.addEventListener("submit", function (e) {
    e.preventDefault();
    var firstBad = null;
    var value = email.value.trim();
    if (!value || !email.checkValidity()) {
      setError(email, emailError, value ? "Check the email address, for example: name@email.com" : "Enter your email to receive the postcard.");
      firstBad = email;
    } else {
      setError(email, emailError, "");
    }
    if (!consent.checked) {
      setError(consent, consentError, "Tick the box to send your postcard.");
      firstBad = firstBad || consent;
    } else {
      setError(consent, consentError, "");
    }
    if (firstBad) { firstBad.focus(); return; }

    // Build the confirmation. Nothing leaves the browser and nothing is saved.
    var text = msg.value.replace(/\s+$/, "");
    var name = nameInput.value.trim();
    $("mock-to").textContent = value;
    $("mock-msg").textContent = text;
    $("mock-sign").textContent = name || "Today's you";
    $("el-msg").textContent = text.slice(0, 70);

    // Forget the address right away: the form is cleared, not stored.
    email.value = "";
    consent.checked = false;

    goTo(3);
    done.classList.remove("is-playing", "is-static");
    void done.offsetWidth;
    done.classList.add(L.reducedMotion() ? "is-static" : "is-playing");
  });

  $("again-btn").addEventListener("click", function () {
    msg.value = DEFAULT_MSG;
    nameInput.value = "";
    $("mock-to").textContent = "";
    $("mock-msg").textContent = "";
    $("mock-sign").textContent = "";
    done.classList.remove("is-playing", "is-static");
    autoFlipped = false;
    setFlipped(false);
    render();
    goTo(1);
    msg.focus({ preventScroll: true });
  });

  /* ---------- Init ---------- */
  if (!msg.value) msg.value = DEFAULT_MSG;
  setFlipped(false);
  flipStatus.textContent = "";
  render();
})();
