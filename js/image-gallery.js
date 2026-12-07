/*
 * Galleria nei modali immagine: frecce precedente/successiva, tastiera e swipe.
 * Ogni modale con [data-gallery-modal] raccoglie come elementi della galleria
 * tutti i pulsanti che lo aprono (data-bs-target="#id"), nell'ordine della pagina.
 */
(function () {
    "use strict";

    const SWIPE_THRESHOLD = 50;

    document.querySelectorAll("[data-gallery-modal]").forEach(function (modal) {
        const image = modal.querySelector("[data-gallery-image]");
        const title = modal.querySelector("[data-gallery-title]");
        const counter = modal.querySelector("[data-gallery-counter]");
        const status = modal.querySelector("[data-gallery-status]");
        const prevButton = modal.querySelector("[data-gallery-prev]");
        const nextButton = modal.querySelector("[data-gallery-next]");
        const body = modal.querySelector(".modal-body");
        const fallbackTitle = title ? title.textContent.trim() : "";
        let triggers = [];
        let index = 0;
        let touchStart = null;

        if (!image) {
            return;
        }

        function collectTriggers() {
            triggers = Array.prototype.filter.call(
                document.querySelectorAll('[data-bs-target="#' + modal.id + '"]'),
                function (trigger) {
                    return Boolean(trigger.getAttribute("data-image"));
                }
            );
        }

        function itemAt(position) {
            const trigger = triggers[position];

            return {
                src: trigger.getAttribute("data-image"),
                title: trigger.getAttribute("data-title") || fallbackTitle
            };
        }

        function preload(position) {
            if (triggers.length < 2) {
                return;
            }

            const preloadImage = new Image();
            preloadImage.src = itemAt((position + triggers.length) % triggers.length).src;
        }

        function show(position, announce) {
            if (!triggers.length) {
                return;
            }

            index = (position + triggers.length) % triggers.length;

            const item = itemAt(index);
            const hasMany = triggers.length > 1;

            image.src = item.src;
            image.alt = item.title;

            if (title) {
                title.textContent = item.title;
            }

            if (counter) {
                counter.textContent = hasMany ? (index + 1) + " / " + triggers.length : "";
            }

            if (status) {
                status.textContent = announce && hasMany
                    ? "Immagine " + (index + 1) + " di " + triggers.length + ": " + item.title
                    : "";
            }

            if (prevButton) {
                prevButton.hidden = !hasMany;
            }

            if (nextButton) {
                nextButton.hidden = !hasMany;
            }

            preload(index + 1);
            preload(index - 1);
        }

        modal.addEventListener("show.bs.modal", function (event) {
            collectTriggers();
            const position = triggers.indexOf(event.relatedTarget);
            show(position >= 0 ? position : 0, false);
        });

        modal.addEventListener("hidden.bs.modal", function () {
            image.removeAttribute("src");
            image.alt = "";

            if (status) {
                status.textContent = "";
            }
        });

        if (prevButton) {
            prevButton.addEventListener("click", function () {
                show(index - 1, true);
            });
        }

        if (nextButton) {
            nextButton.addEventListener("click", function () {
                show(index + 1, true);
            });
        }

        modal.addEventListener("keydown", function (event) {
            if (triggers.length < 2) {
                return;
            }

            if (event.key === "ArrowLeft") {
                event.preventDefault();
                show(index - 1, true);
            } else if (event.key === "ArrowRight") {
                event.preventDefault();
                show(index + 1, true);
            }
        });

        if (body) {
            body.addEventListener("touchstart", function (event) {
                touchStart = event.touches.length === 1
                    ? { x: event.touches[0].clientX, y: event.touches[0].clientY }
                    : null;
            }, { passive: true });

            body.addEventListener("touchend", function (event) {
                if (!touchStart || triggers.length < 2 || event.changedTouches.length !== 1) {
                    touchStart = null;
                    return;
                }

                const deltaX = event.changedTouches[0].clientX - touchStart.x;
                const deltaY = event.changedTouches[0].clientY - touchStart.y;
                touchStart = null;

                if (Math.abs(deltaX) > SWIPE_THRESHOLD && Math.abs(deltaX) > Math.abs(deltaY)) {
                    show(index + (deltaX < 0 ? 1 : -1), true);
                }
            }, { passive: true });
        }
    });
})();
