/**
 * beacon.js — Visitor Fingerprinting Module
 * Educational watering hole simulation demo.
 * Collects browser/system metadata and POSTs to /api/beacon.
 */

(function () {
    "use strict";

    function collectFingerprint() {
        var plugins = [];
        try {
            for (var i = 0; i < navigator.plugins.length; i++) {
                plugins.push(navigator.plugins[i].name);
            }
        } catch (e) {}

        return {
            screen: {
                width:  screen.width,
                height: screen.height,
                avail:  screen.availWidth + "x" + screen.availHeight
            },
            timezone:    Intl.DateTimeFormat().resolvedOptions().timeZone,
            language:    navigator.language || navigator.userLanguage,
            platform:    navigator.platform,
            cookies:     navigator.cookieEnabled,
            doNotTrack:  navigator.doNotTrack,
            colorDepth:  screen.colorDepth,
            plugins:     plugins.slice(0, 10),
            referrer:    document.referrer || "direct",
            href:        window.location.href
        };
    }

    function sendBeacon() {
        var fp = collectFingerprint();
        try {
            fetch("/api/beacon", {
                method:  "POST",
                headers: { "Content-Type": "application/json" },
                body:    JSON.stringify(fp),
                keepalive: true
            });
        } catch (e) {
            // Silently fail — attacker wouldn't want console noise
        }
    }

    // Fire on page load
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", sendBeacon);
    } else {
        sendBeacon();
    }
})();
