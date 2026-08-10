/* Talkies Express — radio console logic.
   Play/pause drive real audio through js/spotify.js (Spotify iFrame API);
   this file renders the LCD/marquee/transport UI and reflects playback state. */
(function () {
  "use strict";

  var els = {};
  var tracks = [];
  var order = [];
  var currentIndex = 0;
  var playing = false;
  var shuffled = false;
  var marqueeResetTimer = null;

  function cacheEls() {
    els.freq = document.getElementById("lcdFreq");
    els.state = document.getElementById("lcdState");
    els.trackText = document.getElementById("trackText");
    els.marquee = document.getElementById("marquee");
    els.marqueeContainer = els.marquee.parentElement;
    els.sub = document.getElementById("lcdSub");
    els.playIcon = document.getElementById("playIcon");
    els.playBtn = document.querySelector('[data-action="playpause"]');
    els.mixBtn = document.querySelector('[data-action="shuffle"]');
    els.prevBtns = document.querySelectorAll('[data-action="prev"]');
    els.nextBtns = document.querySelectorAll('[data-action="next"]');
  }

  function shuffleArray(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a;
  }

  function currentTrack() {
    return tracks[order[currentIndex]];
  }

  function renderTrack() {
    var t = currentTrack();
    if (!t) return;
    var text = t.title + " — " + t.artist;
    els.trackText.textContent = text;
    els.sub.textContent = "on this route: track " + (currentIndex + 1) + " of " + order.length;
    setupMarquee(text);
    dispatchEvent();
  }

  function setupMarquee(text) {
    els.marquee.classList.remove("scrolling");
    els.marquee.style.removeProperty("--marquee-shift");
    els.marquee.style.animationDuration = "";
    if (marqueeResetTimer) { clearTimeout(marqueeResetTimer); }
    marqueeResetTimer = setTimeout(function () {
      var containerW = els.marqueeContainer.clientWidth;
      var textW = els.marquee.scrollWidth;
      if (textW > containerW - 4) {
        var distance = textW - containerW + 40;
        els.marquee.style.setProperty("--marquee-shift", "-" + distance + "px");
        els.marquee.style.animationDuration = Math.max(6, distance / 45) + "s";
        els.marquee.classList.add("scrolling");
      }
    }, 30);
  }

  function setPlaying(v) {
    playing = v;
    els.state.textContent = playing ? "PLAYING" : "PAUSED";
    els.state.classList.toggle("is-playing", playing);
    els.playBtn.classList.toggle("is-active", playing);
    els.playBtn.setAttribute("aria-pressed", String(playing));
    els.playIcon.textContent = playing ? "❚❚" : "►";
    if (playing) els.marquee.classList.remove("paused-marquee");
    else els.marquee.classList.add("paused-marquee");
    dispatchEvent();
  }

  function togglePlay() {
    if (window.TalkiesSpotify && window.TalkiesSpotify.isReady()) {
      window.TalkiesSpotify.togglePlay();
    }
  }

  function syncCurrentTrackToSpotify(autoplay) {
    var t = currentTrack();
    if (t && t.uri && window.TalkiesSpotify) {
      window.TalkiesSpotify.loadTrack(t.uri, autoplay);
    }
  }

  function step(delta) {
    currentIndex = (currentIndex + delta + order.length) % order.length;
    renderTrack();
    syncCurrentTrackToSpotify(playing);
  }

  function shuffleRoute() {
    shuffled = !shuffled;
    els.mixBtn.classList.toggle("is-active", shuffled);
    els.mixBtn.setAttribute("aria-pressed", String(shuffled));
    var current = order[currentIndex];
    order = shuffled ? shuffleArray(order) : order.slice().sort(function (a, b) { return a - b; });
    currentIndex = order.indexOf(current);
    if (currentIndex < 0) currentIndex = 0;
    bumpFrequency();
    renderTrack();
  }

  function bumpFrequency() {
    var base = 106 + Math.floor(Math.random() * 9) * 0.1;
    els.freq.textContent = "FM " + base.toFixed(1);
  }

  function dispatchEvent() {
    window.dispatchEvent(new CustomEvent("talkies:state", {
      detail: { playing: playing, track: currentTrack() }
    }));
  }

  function bindControls() {
    els.playBtn.addEventListener("click", togglePlay);

    window.addEventListener("talkies:spotify-ready", function () {
      els.playBtn.disabled = false;
    });
    window.addEventListener("talkies:spotify-playback", function (e) {
      setPlaying(!e.detail.isPaused);
    });
    els.mixBtn.addEventListener("click", shuffleRoute);
    els.prevBtns.forEach ? els.prevBtns.forEach(function (b) { b.addEventListener("click", function () { step(-1); }); })
      : Array.prototype.forEach.call(els.prevBtns, function (b) { b.addEventListener("click", function () { step(-1); }); });
    Array.prototype.forEach.call(els.nextBtns, function (b) { b.addEventListener("click", function () { step(1); }); });

    window.addEventListener("keydown", function (e) {
      var tag = (document.activeElement && document.activeElement.tagName) || "";
      var isInteractive = tag === "BUTTON" || tag === "A" || tag === "INPUT";
      if (e.code === "Space") {
        if (!isInteractive) { e.preventDefault(); togglePlay(); }
      } else if (e.code === "ArrowRight") {
        e.preventDefault(); step(1);
      } else if (e.code === "ArrowLeft") {
        e.preventDefault(); step(-1);
      }
    });

    window.addEventListener("resize", function () {
      if (currentTrack()) setupMarquee(currentTrack().title + " — " + currentTrack().artist);
    });
  }

  function init(loadedTracks) {
    cacheEls();
    tracks = loadedTracks;
    order = tracks.map(function (_, i) { return i; });
    bindControls();
    renderTrack();

    if (window.TalkiesSpotify && window.TalkiesSpotify.isReady()) {
      syncCurrentTrackToSpotify(false);
    } else {
      window.addEventListener("talkies:spotify-ready", function onReady() {
        window.removeEventListener("talkies:spotify-ready", onReady);
        syncCurrentTrackToSpotify(false);
      });
    }
  }

  window.TalkiesConsole = { init: init };
})();
