/* ============================================
   Natale 2026 - "Il pacchetto rosso"
   Apertura del pacchetto, coriandoli e passaggio all'albero delle foto con la musica
   (l'albero è in natale2026-albero.js).
   ============================================ */
(function () {
    "use strict";

    const root = document.documentElement;
    const STORAGE_KEY = "gbcNatale2026";
    const PALETTE = ["#ec3a1c", "#f2b233", "#0e4a37", "#17694c", "#f4a7c8", "#a8c9ee", "#b5d66b", "#f47b2a", "#d9a6ef"];
    const reducedMotionQuery = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;

    function prefersReducedMotion() {
        return Boolean(reducedMotionQuery && reducedMotionQuery.matches);
    }

    function wait(ms) {
        return new Promise(function (resolve) {
            window.setTimeout(resolve, ms);
        });
    }

    function random(min, max) {
        return min + Math.random() * (max - min);
    }

    function pick(list) {
        return list[Math.floor(Math.random() * list.length)];
    }

    // Link "puliti" quando il sito è servito via http(s), come nel layout principale.
    if (window.location.protocol !== "file:") {
        document.querySelectorAll("[data-root-href]").forEach(function (element) {
            element.setAttribute("href", element.getAttribute("data-root-href"));
        });
    }

    /* ---------- Coriandoli ---------- */

    const confetti = (function () {
        const canvas = document.querySelector("[data-confetti]");
        const context = canvas && canvas.getContext ? canvas.getContext("2d") : null;
        let particles = [];
        let frameId = null;
        let lastTime = 0;
        let width = 0;
        let height = 0;

        if (!context) {
            return { burst: function () {} };
        }

        function resize() {
            const ratio = Math.min(window.devicePixelRatio || 1, 2);
            width = window.innerWidth;
            height = window.innerHeight;
            canvas.width = Math.round(width * ratio);
            canvas.height = Math.round(height * ratio);
            context.setTransform(ratio, 0, 0, ratio, 0, 0);
        }

        function drawShape(particle, time) {
            const size = particle.size;

            switch (particle.shape) {
                case "dot":
                    context.beginPath();
                    context.arc(0, 0, size * 0.42, 0, Math.PI * 2);
                    context.fill();
                    break;
                case "star":
                    context.beginPath();
                    context.moveTo(0, -size * 0.7);
                    context.quadraticCurveTo(size * 0.1, -size * 0.1, size * 0.7, 0);
                    context.quadraticCurveTo(size * 0.1, size * 0.1, 0, size * 0.7);
                    context.quadraticCurveTo(-size * 0.1, size * 0.1, -size * 0.7, 0);
                    context.quadraticCurveTo(-size * 0.1, -size * 0.1, 0, -size * 0.7);
                    context.fill();
                    break;
                case "tree":
                    context.beginPath();
                    context.moveTo(0, -size * 0.6);
                    context.lineTo(size * 0.45, size * 0.5);
                    context.lineTo(-size * 0.45, size * 0.5);
                    context.closePath();
                    context.fill();
                    break;
                default:
                    // Striscia di nastro che "gira" su se stessa.
                    context.scale(1, Math.cos(particle.phase + time / 160));
                    context.fillRect(-size * 0.55, -size * 0.2, size * 1.1, size * 0.4);
            }
        }

        function tick(time) {
            const delta = Math.min(2.5, (time - lastTime) / 16.67 || 1);
            lastTime = time;
            context.clearRect(0, 0, width, height);

            particles = particles.filter(function (particle) {
                return particle.life > 0 && particle.y < height + 40;
            });

            particles.forEach(function (particle) {
                particle.vx *= Math.pow(0.985, delta);
                particle.vy = Math.min(particle.maxFall, particle.vy * Math.pow(0.985, delta) + 0.34 * delta);
                particle.x += (particle.vx + Math.sin(particle.phase + time / 300) * particle.sway) * delta;
                particle.y += particle.vy * delta;
                particle.rotation += particle.spin * delta;
                particle.life -= delta;

                context.save();
                context.globalAlpha = Math.min(1, particle.life / 40);
                context.fillStyle = particle.color;
                context.translate(particle.x, particle.y);
                context.rotate(particle.rotation);
                drawShape(particle, time);
                context.restore();
            });

            if (particles.length) {
                frameId = window.requestAnimationFrame(tick);
            } else {
                context.clearRect(0, 0, width, height);
                frameId = null;
            }
        }

        function burst(x, y, count) {
            resize();
            const scale = Math.max(0.85, Math.min(1.4, width / 420));

            for (let index = 0; index < count; index += 1) {
                particles.push({
                    x: x + random(-30, 30),
                    y: y + random(-10, 10),
                    vx: random(-7, 7) * scale,
                    vy: random(-15, -6) * scale,
                    maxFall: random(2.4, 4.2),
                    sway: random(0.2, 1.3),
                    phase: random(0, Math.PI * 2),
                    rotation: random(0, Math.PI * 2),
                    spin: random(-0.18, 0.18),
                    size: random(7, 14),
                    shape: pick(["dot", "dot", "star", "star", "ribbon", "ribbon", "tree"]),
                    color: pick(PALETTE),
                    life: random(160, 240)
                });
            }

            if (!frameId) {
                lastTime = performance.now();
                frameId = window.requestAnimationFrame(tick);
            }
        }

        window.addEventListener("resize", function () {
            if (frameId) {
                resize();
            }
        });

        return { burst: burst };
    })();

    /* ---------- Apertura del pacchetto ---------- */

    const gift = document.querySelector("[data-gift]");
    const giftBody = gift ? gift.querySelector(".gift-body") : null;
    const openButton = document.querySelector("[data-open]");
    const replayButton = document.querySelector("[data-replay]");
    const videoPlayer = document.querySelector("[data-video]");
    const giftHeading = document.querySelector("[data-gift-heading]");
    const tree = document.querySelector("[data-tree]");
    const albero = window.GBCAlbero || null;
    let isOpening = false;

    function rememberOpen(isOpen) {
        try {
            if (isOpen) {
                window.sessionStorage.setItem(STORAGE_KEY, "open");
            } else {
                window.sessionStorage.removeItem(STORAGE_KEY);
            }
        } catch (error) {
            // La pagina funziona anche senza memoria di sessione.
        }
    }

    function focusWithoutScroll(element) {
        if (!element) {
            return;
        }

        try {
            element.focus({ preventScroll: true });
        } catch (error) {
            element.focus();
        }
    }

    // Il palco dell'albero riempie lo schermo: lo portiamo in vista.
    function scrollToTree(smooth) {
        if (!tree) {
            return;
        }
        const top = tree.getBoundingClientRect().top + window.pageYOffset;
        try {
            window.scrollTo({ top: top, behavior: smooth ? "smooth" : "auto" });
        } catch (error) {
            window.scrollTo(0, top);
        }
    }

    // Il pacchetto aperto passa dalla pagina al palco, dove resta sotto l'albero.
    function revealTree(bodyRect) {
        root.classList.remove("is-gift-opening");
        root.classList.add("is-open");
        rememberOpen(true);
        if (albero) {
            albero.handover(bodyRect);
        }
        scrollToTree(Boolean(bodyRect) && !prefersReducedMotion());
        focusWithoutScroll(giftHeading);
    }

    function burstFromGift() {
        if (!gift) {
            return;
        }

        const rect = gift.getBoundingClientRect();
        confetti.burst(rect.left + rect.width / 2, rect.top + rect.height * 0.35, window.innerWidth < 600 ? 70 : 110);
    }

    function openGift() {
        if (isOpening || root.classList.contains("is-open")) {
            return;
        }

        isOpening = true;
        // La musica parte subito, dentro il tocco: è l'unico modo perché i telefoni la lascino suonare.
        if (albero) {
            albero.play();
        }

        if (!gift || prefersReducedMotion()) {
            revealTree(null);
            isOpening = false;
            return;
        }

        root.classList.add("is-gift-opening");
        gift.classList.add("is-opening", "is-hop");

        wait(400)
            .then(function () {
                gift.classList.add("is-untied");
                return wait(320);
            })
            .then(function () {
                gift.classList.add("is-lid-off");
                burstFromGift();
                return wait(620);
            })
            .then(function () {
                revealTree(giftBody ? giftBody.getBoundingClientRect() : null);
                isOpening = false;
            });
    }

    function closeGift() {
        if (albero) {
            albero.stop();
        }
        // Ricaricare il player ferma il video, che altrimenti continuerebbe a suonare nascosto.
        if (videoPlayer) {
            videoPlayer.setAttribute("src", videoPlayer.getAttribute("src"));
        }
        root.classList.remove("is-open", "is-gift-opening");
        if (gift) {
            gift.className = "gift";
        }
        rememberOpen(false);
        window.scrollTo(0, 0);
        focusWithoutScroll(openButton);
    }

    if (openButton) {
        openButton.addEventListener("click", openGift);
    }

    if (gift) {
        gift.addEventListener("click", openGift);
    }

    if (replayButton) {
        replayButton.addEventListener("click", closeGift);
    }

    // Fine dell'albero: il pulsante porta al video degli auguri, subito sotto, e lo avvia
    // (sui telefoni che non lo permettono basta un tocco sul video).
    const videoButton = document.querySelector("[data-tree-video]");
    const videoHeading = document.querySelector("[data-video-heading]");
    if (videoButton && videoHeading) {
        videoButton.addEventListener("click", function (event) {
            event.preventDefault();
            const frame = videoHeading.parentElement.getBoundingClientRect();
            const top = frame.top + window.pageYOffset - Math.max(12, (window.innerHeight - frame.height) / 2);
            try {
                window.scrollTo({ top: top, behavior: prefersReducedMotion() ? "auto" : "smooth" });
            } catch (error) {
                window.scrollTo(0, top);
            }
            focusWithoutScroll(videoHeading);
            if (videoPlayer && videoPlayer.contentWindow) {
                window.setTimeout(function () {
                    videoPlayer.contentWindow.postMessage(JSON.stringify({ event: "command", func: "playVideo", args: [] }), "*");
                }, 600);
            }
        });
    }

    // Già aperto in questa sessione: l'albero completo, pronto da riascoltare.
    if (albero) {
        if (root.classList.contains("is-open")) {
            albero.showStill();
        } else {
            const later = window.requestIdleCallback || function (fn) { return window.setTimeout(fn, 1200); };
            window.addEventListener("load", function () { later(albero.preload); });
        }
    }
})();
