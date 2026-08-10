/* Talkies Express — bridges the console's play/pause button to real audio
   via Spotify's iFrame API (open.spotify.com/embed/iframe-api/v1). */
(function () {
  "use strict";

  var PLAYLIST_URI = "spotify:playlist:11DEvaQwXynBLvLKCrIvvx";
  var controller = null;
  var ready = false;

  window.onSpotifyIframeApiReady = function (IFrameAPI) {
    var el = document.getElementById("spotifyEmbed");
    if (!el) return;
    IFrameAPI.createController(el, { uri: PLAYLIST_URI, width: "100%", height: 80 }, function (embedController) {
      controller = embedController;
      controller.addListener("ready", function () {
        ready = true;
        window.dispatchEvent(new CustomEvent("talkies:spotify-ready"));
      });
      controller.addListener("playback_update", function (e) {
        var isPaused = !!(e && e.data && e.data.isPaused);
        window.dispatchEvent(new CustomEvent("talkies:spotify-playback", { detail: { isPaused: isPaused } }));
      });
    });
  };

  window.TalkiesSpotify = {
    play: function () { if (controller) controller.play(); },
    pause: function () { if (controller) controller.pause(); },
    togglePlay: function () { if (controller) controller.togglePlay(); },
    loadTrack: function (uri, autoplay) {
      if (!controller || !uri) return;
      controller.loadEntity(uri);
      if (autoplay) controller.play();
    },
    isReady: function () { return ready; }
  };

  var apiScript = document.createElement("script");
  apiScript.src = "https://open.spotify.com/embed/iframe-api/v1";
  apiScript.async = true;
  document.head.appendChild(apiScript);
})();
