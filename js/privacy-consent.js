(function () {
    "use strict";

    const STORAGE_KEY = "gbcThirdPartyContentConsentV1";
    const COOKIE_NAME = "gbc_external_content_consent";
    const WINDOW_NAME_KEY = "gbc-external-content-consent";
    const COOKIE_MAX_AGE = 60 * 60 * 24 * 180;
    const ACCEPTED = "accepted";
    const REJECTED = "rejected";
    // Preferenza applicata finché l'utente non sceglie esplicitamente.
    const DEFAULT_PREFERENCE = ACCEPTED;

    const banner = document.querySelector("[data-consent-banner]");
    const dialog = document.querySelector("[data-consent-dialog]");
    const status = document.querySelector("[data-consent-status]");
    let currentPreference = null;

    function isValidPreference(preference) {
        return preference === ACCEPTED || preference === REJECTED;
    }

    function readCookiePreference() {
        try {
            const cookie = document.cookie.split("; ").find(function (item) {
                return item.startsWith(COOKIE_NAME + "=");
            });
            const preference = cookie ? decodeURIComponent(cookie.split("=").slice(1).join("=")) : null;
            return isValidPreference(preference) ? preference : null;
        } catch (error) {
            return null;
        }
    }

    function readWindowNamePreference() {
        try {
            const pattern = new RegExp("(?:^|;)" + WINDOW_NAME_KEY + "=(accepted|rejected)(?:;|$)");
            const match = window.name.match(pattern);
            return match ? match[1] : null;
        } catch (error) {
            return null;
        }
    }

    function readPreference() {
        try {
            const preference = window.localStorage.getItem(STORAGE_KEY);
            if (isValidPreference(preference)) {
                return preference;
            }
        } catch (error) {
            // Continue with the fallbacks below.
        }

        return readCookiePreference() || readWindowNamePreference();
    }

    function saveCookiePreference(preference) {
        try {
            const secure = window.location.protocol === "https:" ? "; Secure" : "";
            document.cookie = COOKIE_NAME + "=" + encodeURIComponent(preference) +
                "; Path=/; Max-Age=" + COOKIE_MAX_AGE + "; SameSite=Lax" + secure;
        } catch (error) {
            // Continue with the in-memory fallback below.
        }
    }

    function saveWindowNamePreference(preference) {
        try {
            const pattern = new RegExp("(?:^|;)" + WINDOW_NAME_KEY + "=(?:accepted|rejected)(?=;|$)", "g");
            const otherValues = window.name.replace(pattern, "").replace(/^;+|;+$/g, "");
            window.name = (otherValues ? otherValues + ";" : "") + WINDOW_NAME_KEY + "=" + preference;
        } catch (error) {
            // The choice still remains valid in memory for the current page.
        }
    }

    function savePreference(preference) {
        currentPreference = preference;

        try {
            window.localStorage.setItem(STORAGE_KEY, preference);
        } catch (error) {
            // Continue with the fallbacks below.
        }

        saveCookiePreference(preference);
        saveWindowNamePreference(preference);
    }

    function loadExternalContent() {
        document.querySelectorAll("[data-third-party-embed]").forEach(function (embed) {
            const frame = embed.querySelector("iframe[data-consent-src]");
            const placeholder = embed.querySelector("[data-third-party-placeholder]");

            if (!frame) {
                return;
            }

            if (!frame.getAttribute("src")) {
                frame.setAttribute("src", frame.dataset.consentSrc);
            }

            frame.hidden = false;
            if (placeholder) {
                placeholder.hidden = true;
            }
        });
    }

    function blockExternalContent() {
        document.querySelectorAll("[data-third-party-embed]").forEach(function (embed) {
            const frame = embed.querySelector("iframe[data-consent-src]");
            const placeholder = embed.querySelector("[data-third-party-placeholder]");

            if (!frame) {
                return;
            }

            frame.removeAttribute("src");
            frame.hidden = true;
            if (placeholder) {
                placeholder.hidden = false;
            }
        });
    }

    function updateStatus(preference) {
        if (status) {
            status.textContent = preference === ACCEPTED ? "contenuti esterni consentiti" : "contenuti esterni bloccati";
        }
    }

    function closeDialog() {
        if (!dialog || !dialog.hasAttribute("open")) {
            return;
        }

        if (typeof dialog.close === "function") {
            dialog.close();
        } else {
            dialog.removeAttribute("open");
        }

        dialog.classList.remove("privacy-dialog-fallback");
        document.documentElement.classList.remove("privacy-dialog-open");
    }

    function openDialog() {
        if (!dialog || dialog.hasAttribute("open")) {
            return;
        }

        updateStatus(currentPreference);
        document.documentElement.classList.add("privacy-dialog-open");
        if (typeof dialog.showModal === "function") {
            dialog.showModal();
        } else {
            dialog.classList.add("privacy-dialog-fallback");
            dialog.setAttribute("open", "");
            const firstButton = dialog.querySelector("button");
            if (firstButton) {
                firstButton.focus();
            }
        }
    }

    function closeNotices() {
        if (banner) {
            banner.hidden = true;
        }

        closeDialog();
    }

    function setPreference(preference) {
        savePreference(preference);
        updateStatus(preference);

        if (preference === ACCEPTED) {
            loadExternalContent();
        } else {
            blockExternalContent();
        }

        closeNotices();
    }

    document.addEventListener("click", function (event) {
        if (!(event.target instanceof Element)) {
            return;
        }

        const acceptButton = event.target.closest("[data-consent-accept]");
        const rejectButton = event.target.closest("[data-consent-reject]");
        const settingsButton = event.target.closest("[data-consent-settings]");
        const closeButton = event.target.closest("[data-consent-dialog-close]");

        if (acceptButton) {
            setPreference(ACCEPTED);
        } else if (rejectButton) {
            setPreference(REJECTED);
        } else if (settingsButton) {
            openDialog();
        } else if (closeButton) {
            closeDialog();
        }
    });

    document.addEventListener("keydown", function (event) {
        if (event.key === "Escape" && dialog && dialog.classList.contains("privacy-dialog-fallback")) {
            closeDialog();
        }
    });

    if (dialog) {
        dialog.addEventListener("close", function () {
            document.documentElement.classList.remove("privacy-dialog-open");
        });
    }

    const storedPreference = readPreference();
    currentPreference = storedPreference || DEFAULT_PREFERENCE;
    updateStatus(currentPreference);

    if (currentPreference === ACCEPTED) {
        loadExternalContent();
    } else {
        blockExternalContent();
    }

    if (!storedPreference && banner) {
        banner.hidden = false;
    }
})();
