(function () {
  'use strict';

  var MILESTONES = [25, 50, 75, 100];

  // Returns newly crossed milestone percentages, mutates firedMap in place.
  function checkMilestones(currentTime, duration, firedMap) {
    if (!duration || !isFinite(duration) || duration <= 0) return [];
    var pct = (currentTime / duration) * 100;
    var fired = [];
    for (var i = 0; i < MILESTONES.length; i++) {
      var m = MILESTONES[i];
      if (!firedMap[m] && pct >= m) {
        firedMap[m] = true;
        fired.push(m);
      }
    }
    return fired;
  }

  function generateUUID() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
      var r = (Math.random() * 16) | 0;
      return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
    });
  }

  if (typeof document !== 'undefined' && typeof window !== 'undefined') {
    // Must capture before any async boundary — becomes null afterwards.
    var capturedScript = document.currentScript;

    function init() {
      var scriptEl = capturedScript || (function () {
        var tags = document.querySelectorAll('script[data-endpoint]');
        return tags[tags.length - 1] || null;
      }());
      var endpoint = scriptEl ? scriptEl.getAttribute('data-endpoint') : null;
      if (!endpoint) return;

      var VISITOR_KEY = '_ad_tracker_vid';
      var visitorId;
      // Safari throws on localStorage access in private browsing mode.
      try { visitorId = localStorage.getItem(VISITOR_KEY); } catch (_) {}
      if (!visitorId) {
        visitorId = generateUUID();
        try { localStorage.setItem(VISITOR_KEY, visitorId); } catch (_) {}
      }

      var pageUrl = location.href;
      var sessionStart = new Date().toISOString();

      var adEl = document.querySelector('[data-track="ad"]');
      if (!adEl) return;
      var video = adEl.querySelector('video');
      if (!video) return;

      var events = [];
      var milestonesFired = {};
      var viewableSeconds = new Set();
      var isAdVisible = false;
      var hasSent = false;
      var wasMuted = video.muted;

      if (window.IntersectionObserver) {
        var io = new IntersectionObserver(function (entries) {
          isAdVisible = entries[0].intersectionRatio >= 0.5;
        }, { threshold: [0, 0.5, 1.0] });
        io.observe(adEl);
      } else {
        isAdVisible = true;
      }

      function sendPayload() {
        if (hasSent) return;
        hasSent = true;

        var payload = JSON.stringify({
          visitorId: visitorId,
          pageUrl: pageUrl,
          sessionStart: sessionStart,
          sentAt: new Date().toISOString(),
          events: events,
          viewableSeconds: Array.from(viewableSeconds).sort(function (a, b) { return a - b; }),
        });

        var blob = new Blob([payload], { type: 'application/json' });
        var beaconSent = false;
        if (typeof navigator.sendBeacon === 'function') {
          beaconSent = navigator.sendBeacon(endpoint, blob);
        }
        if (!beaconSent) {
          fetch(endpoint, {
            method: 'POST',
            body: payload,
            headers: { 'Content-Type': 'application/json' },
            keepalive: true,
          }).catch(function () {});
        }
      }

      video.addEventListener('timeupdate', function () {
        var t = video.currentTime;
        var fired = checkMilestones(t, video.duration, milestonesFired);
        for (var i = 0; i < fired.length; i++) {
          events.push({ type: 'milestone', pct: fired[i], second: Math.floor(t) });
        }
        if (isAdVisible && !video.paused && !video.ended) {
          viewableSeconds.add(Math.floor(t));
        }
      });

      video.addEventListener('volumechange', function () {
        if (wasMuted && !video.muted) {
          events.push({ type: 'unmute', second: Math.floor(video.currentTime) });
        }
        wasMuted = video.muted;
      });

      video.addEventListener('ended', sendPayload);
      video.addEventListener('error', sendPayload);

      // Detect skip: the host page hides the container via style.display='none'.
      if (window.MutationObserver) {
        var mo = new MutationObserver(function () {
          if (adEl.style.display === 'none' || !document.contains(adEl)) {
            sendPayload();
            mo.disconnect();
          }
        });
        mo.observe(adEl, { attributes: true, attributeFilter: ['style', 'hidden', 'class'] });
      }

      // pagehide covers iOS Safari where beforeunload often doesn't fire.
      window.addEventListener('pagehide', sendPayload);
      window.addEventListener('beforeunload', sendPayload);
    }

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', init);
    } else {
      init();
    }
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      MILESTONES: MILESTONES,
      checkMilestones: checkMilestones,
      generateUUID: generateUUID,
    };
  }
}());
