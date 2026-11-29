(function () {
  var STORAGE_KEY = "site-font";
  var VALID = { literata: true, newsreader: true };

  function applyFont(font) {
    var choice = VALID[font] ? font : "literata";
    document.documentElement.setAttribute("data-font", choice);
    try {
      localStorage.setItem(STORAGE_KEY, choice);
    } catch (e) {}
    var buttons = document.querySelectorAll(".font-toggle button[data-font]");
    for (var i = 0; i < buttons.length; i++) {
      var active = buttons[i].getAttribute("data-font") === choice;
      buttons[i].setAttribute("aria-pressed", active ? "true" : "false");
    }
  }

  var saved = "literata";
  try {
    var stored = localStorage.getItem(STORAGE_KEY);
    if (VALID[stored]) saved = stored;
  } catch (e) {}
  document.documentElement.setAttribute("data-font", saved);

  document.addEventListener("DOMContentLoaded", function () {
    applyFont(saved);
    var group = document.querySelector(".font-toggle");
    if (!group) return;
    group.addEventListener("click", function (ev) {
      var btn = ev.target.closest("button[data-font]");
      if (!btn) return;
      applyFont(btn.getAttribute("data-font"));
    });
  });
})();
