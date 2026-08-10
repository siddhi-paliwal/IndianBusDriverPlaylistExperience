/* Talkies Express — instrument cluster (time / speed / listeners) and wiring. */
(function () {
  "use strict";

  var clockEl = document.getElementById("clockValue");
  var speedEl = document.getElementById("speedValue");
  var listenerEl = document.getElementById("listenerValue");

  var reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var isPlaying = false;
  var speed = 6;
  var speedTarget = 6;
  var listeners = 24;

  function tickClock() {
    var now = new Date();
    var hh = String(now.getHours()).padStart(2, "0");
    var mm = String(now.getMinutes()).padStart(2, "0");
    var ss = String(now.getSeconds()).padStart(2, "0");
    clockEl.textContent = hh + ":" + mm + ":" + ss;
  }

  function tickSpeed() {
    if (isPlaying) {
      speedTarget = 46 + Math.random() * 30;
    } else {
      speedTarget = Math.random() * 6;
    }
    speed += (speedTarget - speed) * 0.18 + (Math.random() - 0.5) * 1.5;
    speed = Math.max(0, Math.min(90, speed));
    speedEl.textContent = Math.round(speed);

    if (window.TalkiesBackground) {
      window.TalkiesBackground.setSpeedHint(Math.max(0, Math.min(1, speed / 80)));
      window.TalkiesBackground.setSpeedMultiplier(0.2 + (speed / 80) * 1.3);
    }
  }

  function tickListeners() {
    listeners += Math.round((Math.random() - 0.45) * 3);
    listeners = Math.max(6, Math.min(120, listeners));
    listenerEl.textContent = listeners + (listeners === 1 ? " traveller is listening" : " travellers are listening");
  }

  function handleStateEvent(e) {
    isPlaying = !!(e.detail && e.detail.playing);
  }
  window.addEventListener("talkies:state", handleStateEvent);

  function loadPlaylist() {
    return fetch("data/playlist.json")
      .then(function (r) { return r.json(); })
      .catch(function () {
        return [{ title: "Talkies Express", artist: "on this route", duration: "--:--" }];
      });
  }

  tickClock();
  tickSpeed();
  tickListeners();
  setInterval(tickClock, 1000);
  setInterval(tickSpeed, reducedMotion ? 4000 : 1200);
  setInterval(tickListeners, reducedMotion ? 12000 : 5000);

  loadPlaylist().then(function (tracks) {
    window.TalkiesConsole.init(tracks);
  });
})();
