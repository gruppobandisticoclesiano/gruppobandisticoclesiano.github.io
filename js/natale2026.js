/* ============================================
   Natale 2026 - "Il pacchetto rosso"
   Apertura del pacchetto, coriandoli e passaggio dalla foto al video.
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
    const giftCard = document.querySelector("[data-gift-card]");
    const openButton = document.querySelector("[data-open]");
    const replayButton = document.querySelector("[data-replay]");
    const videoFrame = document.querySelector("[data-video-frame]");
    const videoPlayer = document.querySelector("[data-video]");
    const giftHeading = document.querySelector("[data-gift-heading]");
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

    // La foto uscita dal pacchetto si trasforma nel riquadro del video (tecnica FLIP).
    function morphCardIntoVideo(firstRect) {
        if (!firstRect || !videoFrame || typeof videoFrame.animate !== "function") {
            return;
        }

        const lastRect = videoFrame.getBoundingClientRect();
        if (!lastRect.width || !lastRect.height) {
            return;
        }

        const translateX = firstRect.left - lastRect.left;
        const translateY = firstRect.top - lastRect.top;
        const scaleX = firstRect.width / lastRect.width;
        const scaleY = firstRect.height / lastRect.height;

        videoFrame.animate([
            {
                transformOrigin: "0 0",
                transform: "translate(" + translateX + "px, " + translateY + "px) scale(" + scaleX + ", " + scaleY + ")"
            },
            { transformOrigin: "0 0", transform: "none" }
        ], {
            duration: 900,
            easing: "cubic-bezier(0.2, 0.9, 0.25, 1)"
        });
    }

    function revealGifts(cardRect) {
        root.classList.remove("is-gift-opening");
        root.classList.add("is-open");
        if (cardRect) {
            root.classList.add("is-revealing");
        }
        window.scrollTo(0, 0);
        morphCardIntoVideo(cardRect);
        rememberOpen(true);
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

        if (!gift || !giftCard || prefersReducedMotion()) {
            revealGifts(null);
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
                return wait(260);
            })
            .then(function () {
                gift.classList.add("is-card-out");
                return wait(860);
            })
            .then(function () {
                gift.classList.add("is-leaving");
                return wait(240);
            })
            .then(function () {
                revealGifts(giftCard.getBoundingClientRect());
                isOpening = false;
            });
    }

    function closeGift() {
        // Ricaricare il player ferma il video, che altrimenti continuerebbe a suonare nascosto.
        if (videoPlayer) {
            videoPlayer.setAttribute("src", videoPlayer.getAttribute("src"));
        }
        root.classList.remove("is-open", "is-revealing", "is-gift-opening");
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
})();
