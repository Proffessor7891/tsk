README.txt

Webhook URL
-----------
https://webhook.site/31184c6c-bf0f-4c13-8e12-179ed1c1ffbf

Open this to see payloads sent during testing.


Script tag
----------
<script src="tracker.built.js" data-endpoint="https://webhook.site/31184c6c-bf0f-4c13-8e12-179ed1c1ffbf"></script>

Drop this just before </body>. The page needs an element with data-track="ad"
containing a <video>. Nothing else required.


Running the test page
---------------------
index2.html already has the tracker wired in. Serve it over HTTP (browsers block
autoplay on file://).

  npx serve .              # then open http://localhost:3000/index2.html
  python -m http.server    # then open http://localhost:8000/index2.html
  VS Code Live Server      # right-click index2.html → Open with Live Server

Walkthrough:
  1. Ad video autoplays muted.
  2. Let it play through 25 / 50 / 75 % to fire milestones.
  3. Unmute the video.
  4. Let it finish or hit Skip Ad — either triggers the payload send.
  5. Check the webhook URL above.


Payload shape
-------------
{
  "visitorId":    "...",          // persistent UUID (localStorage)
  "pageUrl":      "...",
  "sessionStart": "...",          // ISO 8601, when tracker init'd
  "sentAt":       "...",          // ISO 8601, when payload was sent
  "events": [
    { "type": "milestone", "pct": 25,  "second": 3 },
    { "type": "milestone", "pct": 50,  "second": 6 },
    { "type": "milestone", "pct": 75,  "second": 9 },
    { "type": "milestone", "pct": 100, "second": 12 },
    { "type": "unmute",    "second": 2 }
  ],
  "viewableSeconds": [0, 1, 2, 3, 4, 5, ...]
}

viewableSeconds: integer seconds (Math.floor of currentTime) played while
the ad container was >=50% visible in the viewport.


Unit tests
----------
  npm install
  npm test


Files
-----
  tracker.js        source
  tracker.built.js  single-file build (minified)
  tracker.test.js   Jest tests
  package.json
  DECISIONS.txt
  README.txt
  index2.html       test page
