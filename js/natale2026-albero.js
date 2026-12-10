/* ============================================
   Natale 2026 - "Il pacchetto rosso": l'albero delle foto
   Quando il pacchetto si apre parte Jingle Bell Rock suonata dalla banda: l'albero
   (disegnato come la locandina) spunta sul primo attacco e, a tempo di musica,
   le foto della banda entrano in grande, dalle origini a oggi. Ognuna resta ferma
   qualche secondo e poi vola al suo posto sull'albero, dove il nastro senape la lega
   alle altre; solo dopo entra la successiva. Alla fine il nastro torna a chiudere il
   pacchetto e la stella si accende. Se c'è il video degli auguri, entra mentre l'accordo
   finale è tenuto, parte appena si chiude e alla fine si appende anche lui all'albero.
   Foto e video restano cliccabili.

   Per chi guarda dal telefono: inquadratura sempre ferma (niente zoom né panoramiche),
   una sola cosa in movimento alla volta, movimenti brevi e morbidi. Con "riduci movimento"
   le foto si limitano a comparire e scomparire. Tutto è funzione del tempo dell'audio,
   quindi pausa, ripresa e ridimensionamenti restano sincronizzati (durante il video
   comanda il tempo del video). Mentre l'animazione va, la pagina resta ferma sul palco.
   ============================================ */
(function () {
    "use strict";

    const section = document.querySelector("[data-tree]");
    const dataNode = document.getElementById("albero-data");
    const canvas = section ? section.querySelector("[data-tree-canvas]") : null;
    const ctx = canvas && canvas.getContext ? canvas.getContext("2d") : null;

    if (!section || !dataNode || !ctx || typeof Path2D !== "function") {
        return;
    }

    const DATA = JSON.parse(dataNode.textContent);
    const EV = DATA.ev;
    const BARS = DATA.bars;
    const BEAT = (BARS[1] - BARS[0]) / 4;
    const stage = section.querySelector("[data-tree-stage]");
    const audio = section.querySelector("[data-tree-audio]");
    const topBand = section.querySelector("[data-tree-top]");
    const bottomBand = section.querySelector("[data-tree-bottom]");
    const toggle = section.querySelector("[data-tree-toggle]");
    const toggleLabel = section.querySelector("[data-tree-toggle-label]");
    const links = Array.from(section.querySelectorAll("[data-tree-photo]"));
    const videoEl = section.querySelector("[data-tree-video]");
    const titleEl = section.querySelector("[data-tree-title]");
    const tagEl = section.querySelector("[data-tree-tag]");
    const root = document.documentElement;
    const reducedQuery = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;

    const C = {
        red: "#ec3a1c", redDark: "#c42a12", sparkleRed: "#f86a4b", mustard: "#f2b233", mustardLight: "#ffd97a",
        green: "#0e4a37", greenDeep: "#0b3d2d", green2: "#17694c", lime: "#b5d66b", blue: "#a8c9ee",
        pink: "#f4a7c8", orange: "#f47b2a", lilac: "#d9a6ef", trunk: "#7b4b2c", paper: "247, 240, 225",
        card: "#fffaf0", redText: "#c42a12"
    };

    /* ---------- utilità ---------- */

    function mulberry32(seed) {
        let a = seed;
        return function () {
            a |= 0; a = a + 0x6D2B79F5 | 0;
            let t = Math.imul(a ^ a >>> 15, 1 | a);
            t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
            return ((t ^ t >>> 14) >>> 0) / 4294967296;
        };
    }
    let rnd = mulberry32(2026);
    const R = (a, b) => a + (b - a) * rnd();
    const J = (amount) => (rnd() * 2 - 1) * amount;
    const rad = (d) => d * Math.PI / 180;
    const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
    const lerp = (a, b, u) => a + (b - a) * u;
    const prog = (t, t0, t1) => clamp((t - t0) / (t1 - t0));
    const easeIO = (u) => u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
    const easeOut = (u) => 1 - Math.pow(1 - u, 3);
    const easeOutBack = (u) => { const c1 = 1.5, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };
    const f = (n) => +n.toFixed(3);
    const P = (p) => f(p[0]) + "," + f(p[1]);

    /* ---------- forme "disegnate a mano", come nella locandina ---------- */

    function wobblyRect(x, y, w, h, o) {
        o = o || {};
        const j = o.j === undefined ? 0.45 : o.j, r = o.r === undefined ? 1.5 : o.r, cj = o.cj === undefined ? 0.55 : o.cj;
        const step = o.step || 45;
        const q = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map((p) => [p[0] + J(cj), p[1] + J(cj)]);
        let d = "";
        for (let i = 0; i < 4; i++) {
            const a = q[i], b = q[(i + 1) % 4], c = q[(i + 2) % 4];
            const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
            const u = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
            const n = [-u[1], u[0]];
            const s = [a[0] + u[0] * r, a[1] + u[1] * r];
            const e = [b[0] - u[0] * r, b[1] - u[1] * r];
            if (i === 0) d += "M" + P(s);
            const nseg = Math.max(1, Math.round(len / step));
            let prev = s;
            for (let k = 1; k <= nseg; k++) {
                const t = k / nseg;
                const pt = k === nseg ? e : [s[0] + (e[0] - s[0]) * t + n[0] * J(j), s[1] + (e[1] - s[1]) * t + n[1] * J(j)];
                const j1 = J(j), j2 = J(j);
                const c1 = [prev[0] + (pt[0] - prev[0]) / 3 + n[0] * j1, prev[1] + (pt[1] - prev[1]) / 3 + n[1] * j1];
                const c2 = [prev[0] + (pt[0] - prev[0]) * 2 / 3 + n[0] * j2, prev[1] + (pt[1] - prev[1]) * 2 / 3 + n[1] * j2];
                d += "C" + P(c1) + " " + P(c2) + " " + P(pt);
                prev = pt;
            }
            const len2 = Math.hypot(c[0] - b[0], c[1] - b[1]);
            const u2 = [(c[0] - b[0]) / len2, (c[1] - b[1]) / len2];
            d += "Q" + P(b) + " " + P([b[0] + u2[0] * r, b[1] + u2[1] * r]);
        }
        return d + "Z";
    }

    // Segmento leggermente ondulato (senza il "M" iniziale se cont = true).
    function wline(x1, y1, x2, y2, j, step, cont) {
        const len = Math.hypot(x2 - x1, y2 - y1) || 1;
        const u = [(x2 - x1) / len, (y2 - y1) / len];
        const n = [-u[1], u[0]];
        const nseg = Math.max(1, Math.round(len / (step || 40)));
        let d = cont ? "" : "M" + P([x1, y1]);
        let prev = [x1, y1];
        for (let k = 1; k <= nseg; k++) {
            const t = k / nseg;
            const pt = k === nseg ? [x2, y2] : [x1 + (x2 - x1) * t + n[0] * J(j), y1 + (y2 - y1) * t + n[1] * J(j)];
            const j1 = J(j), j2 = J(j);
            const c1 = [prev[0] + (pt[0] - prev[0]) / 3 + n[0] * j1, prev[1] + (pt[1] - prev[1]) / 3 + n[1] * j1];
            const c2 = [prev[0] + (pt[0] - prev[0]) * 2 / 3 + n[0] * j2, prev[1] + (pt[1] - prev[1]) * 2 / 3 + n[1] * j2];
            d += "C" + P(c1) + " " + P(c2) + " " + P(pt);
            prev = pt;
        }
        return d;
    }

    const opFill = (d, c) => ({ k: "f", p: new Path2D(d), c });
    const opStroke = (d, c, w, cap) => ({ k: "s", p: new Path2D(d), c, w, cap: cap || "butt" });
    function opEllipse(cx, cy, rx, ry, c, rot) {
        const p = new Path2D();
        p.ellipse(cx, cy, rx, ry, rad(rot || 0), 0, Math.PI * 2);
        return { k: "f", p, c };
    }
    const opGroup = (ops, o) => Object.assign({ k: "g", ops }, o || {});

    function drawOps(g, ops) {
        for (const o of ops) {
            if (o.k === "f") {
                g.fillStyle = o.c; g.fill(o.p);
            } else if (o.k === "s") {
                g.strokeStyle = o.c; g.lineWidth = o.w; g.lineCap = o.cap; g.lineJoin = "round"; g.stroke(o.p);
            } else if (o.k === "g") {
                g.save();
                if (o.rot) { g.translate(o.cx || 0, o.cy || 0); g.rotate(rad(o.rot)); g.translate(-(o.cx || 0), -(o.cy || 0)); }
                if (o.clip) g.clip(o.clip);
                drawOps(g, o.ops);
                g.restore();
            }
        }
    }

    // Fiocco: due asole a goccia e due code.
    function bow(cx, cy, o) {
        const s = o.size, sw = o.sw, col = o.color;
        const loops = o.loops || [-152, -28], tails = o.tails || [112, 68];
        const tl = o.tailLen || s * 1.15, wl = o.loopW || s * 0.52;
        let d = "";
        for (const a0 of loops) {
            const a = rad(a0 + J(5)), L = s * R(0.93, 1.07), w = wl * R(0.9, 1.1);
            const dir = [Math.cos(a), Math.sin(a)], per = [-dir[1], dir[0]];
            const T = [cx + dir[0] * L, cy + dir[1] * L];
            const p1 = [cx + dir[0] * 0.3 * L + per[0] * 0.75 * w, cy + dir[1] * 0.3 * L + per[1] * 0.75 * w];
            const p2 = [T[0] + per[0] * 0.6 * w, T[1] + per[1] * 0.6 * w];
            const p3 = [T[0] - per[0] * 0.6 * w, T[1] - per[1] * 0.6 * w];
            const p4 = [cx + dir[0] * 0.3 * L - per[0] * 0.75 * w, cy + dir[1] * 0.3 * L - per[1] * 0.75 * w];
            d += "M" + P([cx, cy]) + "C" + P(p1) + " " + P(p2) + " " + P(T) + "C" + P(p3) + " " + P(p4) + " " + P([cx, cy]);
        }
        for (const a0 of tails) {
            const a = rad(a0 + J(4)), L = tl * R(0.9, 1.08);
            const dir = [Math.cos(a), Math.sin(a)], per = [-dir[1], dir[0]];
            const wv = L * 0.1 * (rnd() < 0.5 ? -1 : 1);
            const E = [cx + dir[0] * L, cy + dir[1] * L];
            const q1 = [cx + dir[0] * 0.33 * L + per[0] * wv, cy + dir[1] * 0.33 * L + per[1] * wv];
            const q2 = [cx + dir[0] * 0.66 * L - per[0] * wv, cy + dir[1] * 0.66 * L - per[1] * wv];
            d += "M" + P([cx, cy]) + "C" + P(q1) + " " + P(q2) + " " + P(E);
        }
        return [opStroke(d, col, sw, "round"), opEllipse(cx, cy, sw * 1.05, sw * 0.9, col)];
    }

    function sparklePath(x, y, r) {
        const k = 0.16;
        return "M" + P([x, y - r]) + "Q" + P([x + r * k, y - r * k]) + " " + P([x + r * 0.8, y]) +
            "Q" + P([x + r * k, y + r * k]) + " " + P([x, y + r]) +
            "Q" + P([x - r * k, y + r * k]) + " " + P([x - r * 0.8, y]) +
            "Q" + P([x - r * k, y - r * k]) + " " + P([x, y - r]) + "Z";
    }

    // Motivi delle carte regalo (dalla locandina; misure in mm).
    function lattice(b, o, fn) {
        const sx = b.w / o.cols, sy = b.h / o.rows, out = [];
        for (let j = 0; j < o.rows; j++) {
            const odd = o.half && j % 2 === 1;
            const n = odd ? o.cols + 1 : o.cols;
            for (let i = 0; i < n; i++) out.push(...fn(b.x + (odd ? sx * i : sx * (i + 0.5)), b.y + sy * (j + 0.5)));
        }
        return out;
    }
    function treeMotif(x, y, s, col) {
        const w1 = s * 0.56, w2 = s * 0.84;
        const d = "M" + P([x, y - s * 0.5]) + "L" + P([x + w1 / 2, y - s * 0.02]) + "L" + P([x - w1 / 2, y - s * 0.02]) + "Z" +
            "M" + P([x, y - s * 0.24]) + "L" + P([x + w2 / 2, y + s * 0.36]) + "L" + P([x - w2 / 2, y + s * 0.36]) + "Z" +
            "M" + P([x - s * 0.07, y + s * 0.34]) + "h" + f(s * 0.14) + "v" + f(s * 0.16) + "h" + f(-s * 0.14) + "Z";
        return [opFill(d, col), opStroke(d, col, s * 0.07)];
    }
    function eighth(x, y, s, col, rot) {
        x -= s * 0.055;
        const hx = x - s * 0.1, hy = y + s * 0.32, sx = hx + s * 0.17, top = y - s * 0.5, sw = s * 0.08;
        return [opGroup([
            opEllipse(hx, hy, s * 0.2, s * 0.145, col, -22),
            opStroke("M" + P([sx, hy - s * 0.02]) + "V" + f(top) + "c" + f(s * 0.04) + "," + f(s * 0.2) + " " + f(s * 0.34) + "," + f(s * 0.22) + " " + f(s * 0.22) + "," + f(s * 0.55), col, sw, "round")
        ], { rot: rot, cx: x + s * 0.055, cy: y })];
    }
    function stripes(b, sp, sw, col) {
        const out = [];
        for (let xx = b.x + ((b.w / sp) % 1) * sp / 2 - sp; xx < b.x + b.w + sw; xx += sp) {
            out.push(opStroke(wline(xx, b.y - 2, xx + J(0.5), b.y + b.h + 2, 0.3), col, sw));
        }
        return out;
    }
    function giftBox(b) {
        const d = wobblyRect(b.x, b.y, b.w, b.h);
        const ops = [opFill(d, b.fill)];
        if (b.pattern) ops.push(opGroup(b.pattern(b), { clip: new Path2D(d) }));
        for (const r of b.ribbons || []) {
            if (r.dir === "v") {
                const xx = b.x + b.w * r.at;
                ops.push(opStroke(wline(xx, b.y - 0.6, xx + J(0.6), b.y + b.h + 0.6, 0.35), r.color, r.w));
            } else {
                const yy = b.y + b.h * r.at;
                ops.push(opStroke(wline(b.x - 0.6, yy, b.x + b.w + 0.6, yy + J(0.6), 0.35), r.color, r.w));
            }
        }
        if (b.bow) ops.push(...bow(b.x + b.w * b.bow.at[0], b.y + b.h * b.bow.at[1], b.bow));
        return ops;
    }

    // Regali sotto l'albero (mm; il pacchetto rosso è largo 84 mm al centro, a x = -42..42).
    function makeGifts(spread) {
        rnd = mulberry32(31);
        const X = (x) => x * spread;
        const back = [
            { x: X(-150), y: -62, w: 62, h: 62, fill: C.blue,
                pattern: (b) => lattice(b, { cols: 3, rows: 3, half: true }, (x, y) => eighth(x, y, 8, C.mustard, R(-12, 12))),
                ribbons: [{ dir: "v", at: 0.5, w: 3.2, color: C.red }],
                bow: { at: [0.5, 0], size: 14, sw: 3, color: C.red, loops: [-150, -30], tails: [100, 80], tailLen: 18 } },
            { x: X(96), y: -70, w: 66, h: 70, fill: C.lime,
                pattern: (b) => lattice(b, { cols: 4, rows: 5, half: true }, (x, y) => treeMotif(x, y, 9.5, C.green2)),
                ribbons: [{ dir: "v", at: 0.5, w: 4, color: C.red }],
                bow: { at: [0.5, 0], size: 17, sw: 3.4, color: C.red, loops: [-145, -35], tails: [104, 76], tailLen: 30, loopW: 9 } }
        ];
        const front = [
            { x: X(-96), y: -44, w: 58, h: 44, fill: C.green,
                pattern: (b) => lattice(b, { cols: 3, rows: 2, half: true }, (x, y) => eighth(x, y, 8.2, C.lilac, R(-12, 12))),
                ribbons: [{ dir: "v", at: 0.5, w: 3.4, color: C.lime }],
                bow: { at: [0.5, 0], size: 13.5, sw: 2.9, color: C.lime, loops: [-150, -30], tails: [96, 84], tailLen: 10 } },
            { x: X(50), y: -40, w: 76, h: 40, fill: C.pink,
                pattern: (b) => stripes(b, 6.4, 3, C.orange),
                ribbons: [{ dir: "h", at: 0.5, w: 2.6, color: C.red }],
                bow: { at: [0.55, 0.5], size: 11, sw: 2.5, color: C.red, loops: [-160, -20], tails: [125, 55], tailLen: 11 } },
            { x: X(-205), y: -50, w: 52, h: 50, fill: C.mustard,
                pattern: (b) => lattice(b, { cols: 3, rows: 3, half: true }, (x, y) => [opEllipse(x, y, 3.8, 3.5, C.pink)]),
                ribbons: [{ dir: "v", at: 0.47, w: 3, color: C.green2 }, { dir: "h", at: 0.47, w: 3, color: C.green2 }],
                bow: { at: [0.47, 0.47], size: 12, sw: 2.6, color: C.green2, loops: [-155, -25], tails: [115, 65], tailLen: 14 } },
            { x: X(140), y: -46, w: 60, h: 46, fill: C.green2,
                pattern: (b) => lattice(b, { cols: 4, rows: 3, half: true }, (x, y) => [opFill(sparklePath(x, y, 3.2), C.mustard)]),
                ribbons: [{ dir: "v", at: 0.3, w: 3, color: C.lilac }, { dir: "h", at: 0.4, w: 3, color: C.lilac }],
                bow: { at: [0.3, 0.4], size: 13, sw: 2.7, color: C.lilac, loops: [-160, -20], tails: [118, 62], tailLen: 16 } }
        ];
        return { back: back.flatMap(giftBox), front: front.flatMap(giftBox), extent: 210 * spread };
    }

    // Il pacchetto rosso, identico a quello della pagina (stessi tracciati SVG).
    const PK = {
        body: new Path2D("M1.2 0L198.6 1.2L200 132L0 131Z"),
        bodyBand: new Path2D("M1.2 0L198.6 1.2V9L1 8Z"),
        bodyRibbon: { x: 89, w: 22.4 },
        lid: new Path2D("M1.4 0.6L218.6 0L220 39.4L0 40Z"),
        lidBand: new Path2D("M0.2 33L219.8 32.6L220 39.4L0 40Z"),
        lidRibbon: { x: 98.6, w: 23 },
        bowLoops: new Path2D("M0 0C-5-13-25-23-29-12C-31-3-13 1 0 0M0 0C5-13 25-23 29-12C31-3 13 1 0 0M-1 1C-4 9-9 17-15 27M1 1C4 9 9 17 15 27")
    };
    let sparklePattern = null;
    function packetPattern() {
        if (sparklePattern) return sparklePattern;
        const k = 4, tile = document.createElement("canvas");
        tile.width = tile.height = 34 * k;
        const g = tile.getContext("2d");
        g.scale(k, k);
        g.fillStyle = C.sparkleRed;
        g.fill(new Path2D("M10 3Q11 9.5 17 10.5Q11 11.5 10 18Q9 11.5 3 10.5Q9 9.5 10 3Z"));
        g.beginPath(); g.arc(27, 26, 2.2, 0, Math.PI * 2); g.fill();
        sparklePattern = ctx.createPattern(tile, "repeat");
        if (sparklePattern && sparklePattern.setTransform && window.DOMMatrix) {
            sparklePattern.setTransform(new DOMMatrix([1 / k, 0, 0, 1 / k, 0, 0]));
        }
        return sparklePattern;
    }

    /* ---------- le foto ---------- */

    // Misure delle stampe in "mm" (la foto ha area fissa), poi scalate in pixel dal layout.
    const HANG = 5.6;        // dal nodo del fiocco al bordo superiore della stampa
    const BORDER = 3.2;      // bordo di carta
    const BOTTOM = 5.6;      // margine inferiore della carta, appena più alto come nelle stampe
    const BOW_TOP = 3.5;     // quanto il fiocco (rimpicciolito) sporge sopra il nodo della foto in grande
    const SWING = rad(4.5);  // oscillazione quando la foto si appende
    const FLY = 0.85;        // durata del volo verso l'albero (come in prep_web.py)
    // Cappelli di Babbo Natale (in unità della testa): bordo, curva del bordo, pompon, durata della caduta.
    const HAT = { bw: 1.36, bt: 0.3, curve: 0.1, pom: 0.38, fall: 0.3 };

    // Il video degli auguri (se c'è) è l'ultima "stampa": entra dopo l'accordo finale e si appende per ultimo.
    const VD = DATA.video && videoEl ? DATA.video : null;
    const items = DATA.photos.concat(VD ? [Object.assign({ video: true }, VD)] : []);
    const NP = DATA.photos.length;

    rnd = mulberry32(77);
    const prints = items.map(function (d, i) {
        const link = links[i];
        const video = Boolean(d.video);
        const asp = clamp(d.w / d.h, video ? 0.5 : 0.75, video ? 2 : 1.75);
        const pw = 72 * Math.sqrt(asp), ph = 72 / Math.sqrt(asp);
        const bm = BOTTOM;
        const thumbSrc = link ? link.getAttribute("data-thumb") : d.thumb;
        const midSrc = link ? link.getAttribute("data-mid") : (video ? d.poster : d.mid);
        const p = {
            i, d, video, asp, pw, ph, bm, tw: pw + 2 * BORDER, th: ph + BORDER + bm,
            thumbSrc, midSrc,
            fullSrc: video ? midSrc : (link ? link.getAttribute("href") : d.full),
            videoSrc: video ? (link ? link.getAttribute("href") : d.src) : null,
            thumb: null, cardImg: null, sprite: null, card: null, link,
            // Tempi: la foto entra quando la precedente è arrivata sull'albero (la prima entra da sola),
            // resta ferma fino al suo turno, poi vola sull'albero e si appende. Una cosa alla volta.
            t0: d.t0, t1: d.t1,
            in0: i === 0 ? d.t0 - 0.22 : d.t0 + FLY - 0.12, in1: i === 0 ? d.t0 + 0.42 : d.t0 + FLY + 0.26,
            fly0: d.t1, land: d.t1 + FLY
        };
        if (video) setVideoTimes(p, d.dur);
        const x = -p.tw / 2, y = HANG;
        p.outer = new Path2D(wobblyRect(x, y, p.tw, p.th, { j: 0.32, step: 30 }));
        p.inner = new Path2D(wobblyRect(x + BORDER, y + BORDER, pw, ph, { j: 0.14, r: 0.5, cj: 0.14, step: 30 }));
        p.bow = bow(0, 0, { size: 8.5, sw: 2.5, color: C.mustard, loops: [-162, -18], tails: [104, 76], tailLen: 6, loopW: 5.4 });
        p.tilt = rad(i % 2 ? 1.1 : -1.1);
        p.rest = rad((i % 2 ? 1 : -1) * R(0.8, 2.4));
        // Ritaglio centrale per le foto molto larghe o molto alte (il video resta intero).
        const ia = video ? asp : d.w / d.h;
        p.crop = ia > asp ? { sx: (1 - asp / ia) / 2, sy: 0, sw: asp / ia, sh: 1 } : { sx: 0, sy: (1 - ia / asp) / 2, sw: 1, sh: ia / asp };
        p.hats = !video && d.hats && d.hats.length ? setupHats(p, d.hats) : null;
        return p;
    });
    const N = prints.length;
    const V = VD ? prints[N - 1] : null;

    // Tempi del video: entra durante l'accordo finale, parte quando l'accordo si chiude (fine del brano),
    // alla fine torna la copertina e vola sull'albero. EV.end: da qui in poi l'animazione è finita.
    function setVideoTimes(p, dur) {
        p.dur = dur;
        p.in0 = EV.videoIn; p.in1 = EV.videoIn + 0.5;
        p.vStart = EV.musicEnd; p.vEnd = p.vStart + dur;
        p.fly0 = p.vEnd + 0.75; p.land = p.fly0 + FLY;
        EV.end = p.land + 0.25;
    }
    if (!VD) EV.end = EV.musicEnd;

    // Con "riduci movimento" la foto non vola: sparisce dal centro e compare sull'albero.
    const hangTime = (p) => state.rm ? p.fly0 + 0.25 : p.land;

    /* ---------- layout: tutto in pixel CSS del palco ---------- */

    // Profilo dell'albero (frazioni): piani a trapezio che si sovrappongono, ognuno più largo del precedente.
    const TIERS4 = [[0, 0.30, 0, 0.5], [0.24, 0.53, 0.31, 0.72], [0.47, 0.77, 0.5, 0.88], [0.71, 1, 0.66, 1]];
    const TIERS3 = [[0, 0.40, 0, 0.6], [0.32, 0.70, 0.4, 0.82], [0.62, 1, 0.6, 1]];
    const TIERS = N > 36 ? TIERS4 : TIERS3;
    const AVG_TH = prints.reduce((a, p) => a + p.th, 0) / Math.max(1, N);

    let L = null;          // layout corrente
    let layoutKey = 0;     // cambia a ogni ridimensionamento (per rifare le immagini pre-disegnate)
    let dpr = 1;

    function envelope(tiers, y) {
        let w = 0;
        for (const tr of tiers) {
            if (y >= tr[0] - 1e-6 && y <= tr[1] + 1e-6) w = Math.max(w, lerp(tr[2], tr[3], (y - tr[0]) / (tr[1] - tr[0])));
        }
        return w;
    }

    // Disposizione in file con foto di lato "s" (px per 72 mm): righe e capienza di ciascuna.
    // Le larghezze sono quelle delle foto in ordine (ciclico), quindi la stima è fedele.
    function pack(s, box, tiers) {
        const m = s / 72;
        const gap = 0.17 * s, rowGap = 0.3 * s, margin = 0.08 * s;
        const thA = AVG_TH * m;
        const hwAt = (y) => envelope(tiers, (y - box.top) / box.h) * box.hw;
        const rows = [];
        let y = box.top + 0.05 * box.h, i = 0, total = 0;
        while (y + HANG * m + thA < box.limit) {
            const usable = Math.min(hwAt(y - 0.1 * s), hwAt(y + HANG * m + thA)) - margin;
            let width = -gap, n = 0;
            while (n < 200) {
                const w = prints[(i + n) % N].tw * m;
                if (width + gap + w > 2 * usable) break;
                width += gap + w; n++;
            }
            if (!n) { y += 0.25 * s; continue; }
            rows.push({ y, cap: n });
            total += n; i += n;
            y += HANG * m + thA + rowGap;
        }
        return { rows, total, m, gap };
    }

    // Distanza verticale di un elemento dal riquadro della scena (ignora transform e translate).
    function offsetIn(el, anc) {
        let y = 0;
        while (el && el !== anc) {
            y += el.offsetTop;
            el = el.offsetParent;
        }
        return y;
    }

    function computeLayout(W, H) {
        // Schermi larghi: foto in grande a sinistra, albero a destra (nessuna sovrapposizione).
        const wide = W >= 640 && W / H >= 1.25;
        stage.classList.toggle("is-wide", wide);
        // Misure delle bande con il lettore al suo posto (alla fine la banda in basso cambia forma).
        const doneNow = stage.classList.contains("is-done");
        if (doneNow) stage.classList.remove("is-done");
        // offsetTop/offsetHeight: misure senza gli spostamenti (translate) della fine.
        const titleTop = titleEl ? offsetIn(titleEl, stage) : 0;
        const titleBottom = titleEl ? titleTop + titleEl.offsetHeight : 0;
        let bandH = bottomBand ? bottomBand.offsetHeight : 64;
        const topH = topBand ? topBand.offsetHeight : 70;
        // Alla fine la banda in basso ha il cartellino e il titolo diventa gli auguri.
        let bandDone = 0, endTop = titleTop, endH = titleBottom - titleTop;
        if (bottomBand) {
            stage.classList.add("is-done");
            bandDone = bottomBand.offsetHeight;
            if (titleEl) {
                endTop = offsetIn(titleEl, stage);
                endH = titleEl.offsetHeight;
            }
            stage.classList.remove("is-done");
            // Il cartellino finale (inclinato, col laccio) deve stare nello stesso spazio del lettore.
            if (!wide) bandH = Math.max(bandH, bandDone + 8);
        }
        if (doneNow) stage.classList.add("is-done");
        // Schermi larghi, alla fine: auguri, cartellino e "Riascolta" si raccolgono al centro della colonna.
        if (wide) {
            const gap = 22;
            const y0 = Math.max(endTop, (H - endH - gap - bandDone) / 2);
            stage.style.setProperty("--end-title-y", Math.round(y0 - endTop) + "px");
            stage.style.setProperty("--end-band-y", Math.round(y0 + endH + gap - (H - bandDone)) + "px");
        }
        const colX = wide ? Math.round(W * 0.46) : 0;
        const top = wide ? 26 : topH;
        const bottom = wide ? 22 : bandH;
        const treeW = W - colX;
        const availW = treeW - 16, availH = H - top - bottom;
        const cx = colX + treeW / 2;
        // Il pacchetto rosso sotto l'albero.
        const gw = clamp(Math.min(availW * 0.27, availH * 0.17), 62, 170);
        const floorY = H - bottom - 4;
        const bodyW = gw * 0.88, bodyH = bodyW * 0.66;
        const starR = clamp(Math.min(availW, availH) * 0.034, 9, 26);
        // L'albero scende fin dietro i regali; le foto si fermano sopra i regali.
        const box = { top: top + starR * 1.9, bottom: floorY - gw * 0.6, limit: floorY - gw * 0.8 };
        box.h = box.bottom - box.top;
        box.hw = Math.min(availW / 2, box.h * 0.48);
        box.cx = cx;
        const tiers = TIERS;

        // Lato delle foto più grande possibile con tutte le foto dentro l'albero (ricerca binaria).
        let lo = 4, hi = 400;
        for (let k = 0; k < 30; k++) {
            const mid = (lo + hi) / 2;
            if (pack(mid, box, tiers).total >= N) lo = mid; else hi = mid;
        }
        const s = lo;
        const res = pack(s, box, tiers);
        // Le foto in più rispetto alla capienza si tolgono in proporzione, file meno piene ma uniformi.
        const caps = res.rows.map((r) => r.cap);
        const sum = caps.reduce((a, b) => a + b, 0);
        const exact = caps.map((c) => c * N / sum);
        const counts = exact.map((x) => Math.max(1, Math.floor(x)));
        let left = N - counts.reduce((a, b) => a + b, 0);
        const order = exact.map((x, r) => [x - Math.floor(x), r]).sort((a, b) => b[0] - a[0]);
        for (let k = 0; left > 0; k = (k + 1) % order.length) {
            const r = order[k][1];
            if (counts[r] < caps[r]) { counts[r]++; left--; }
        }
        for (let r = counts.length - 1; left < 0; r = r > 0 ? r - 1 : counts.length - 1) {
            if (counts[r] > 1) { counts[r]--; left++; }
        }
        let idx = 0;
        res.rows = res.rows.map((r, k) => ({ y: r.y, ps: prints.slice(idx, idx += counts[k]) })).filter((r) => r.ps.length);

        const m = res.m;
        res.rows.forEach(function (row, r) {
            const dir = r % 2 === 0 ? -1 : 1;     // la prima fila (una foto) al centro, poi si alterna
            const total = row.ps.reduce((a, p) => a + p.tw * m, 0) + res.gap * (row.ps.length - 1);
            let x = box.cx - dir * total / 2;
            row.ps.forEach(function (p) {
                p.pinX = x + dir * p.tw * m / 2;
                p.pinY = row.y;
                p.row = r;
                x += dir * (p.tw * m + res.gap);
            });
            row.hw = total / 2;
        });

        // Piani dell'albero in pixel, con bordi appena ondulati.
        rnd = mulberry32(5);
        const jt = Math.max(0.6, box.hw * 0.004);
        const tierShapes = tiers.map(function (tr, k) {
            const y0 = box.top + tr[0] * box.h, y1 = box.top + tr[1] * box.h;
            const w0 = tr[2] * box.hw, w1 = tr[3] * box.hw;
            const curve = (y1 - y0) * 0.07;
            let d;
            if (k === 0) {
                const tip = Math.max(2, starR * 0.5);
                d = "M" + P([cx - tip * 0.5, y0 + tip]) + "Q" + P([cx, y0 - tip * 0.3]) + " " + P([cx + tip * 0.5, y0 + tip]) +
                    wline(cx + tip * 0.5, y0 + tip, cx + w1, y1, jt, 30, true) +
                    "Q" + P([cx, y1 + curve * 2]) + " " + P([cx - w1, y1]) + wline(cx - w1, y1, cx - tip * 0.5, y0 + tip, jt, 30, true) + "Z";
            } else {
                d = "M" + P([cx - w0, y0]) + "L" + P([cx + w0, y0]) + wline(cx + w0, y0, cx + w1, y1, jt, 30, true) +
                    "Q" + P([cx, y1 + curve * 2]) + " " + P([cx - w1, y1]) + wline(cx - w1, y1, cx - w0, y0, jt, 30, true) + "Z";
            }
            const path = new Path2D(d);
            // Stelline a mezza goccia, in una griglia sfalsata (rade, per non affollare).
            const sp = [], step = clamp(s * 0.7, 16, 60), r = clamp(s * 0.07, 1.6, 5.5);
            let row = 0;
            for (let yy = y0 + step * 0.6; yy < y1 + step; yy += step * 0.82, row++) {
                for (let xx = cx - w1 - step + (row % 2 ? step / 2 : 0); xx < cx + w1 + step; xx += step) {
                    sp.push({ p: new Path2D(sparklePath(xx + J(step * 0.06), yy + J(step * 0.06), r)), y: yy });
                }
            }
            return { path, y0, y1, w0, w1, sparkles: sp, shadow: k < tiers.length - 1 };
        });

        // Regali: distanziati quanto basta per stare nella colonna dell'albero.
        const g = bodyW / 84;                   // px per mm dei regali
        const spread = clamp((availW / 2 - 6) / (210 * g), 0.62, 1);
        const gifts = makeGifts(spread);
        const trunk = { x: cx - gw * 0.15, y: box.bottom - box.h * 0.03, w: gw * 0.3, h: floorY - box.bottom };

        // Stella e nastro.
        const star = { x: cx, y: box.top - starR * 0.15, r: starR };
        const ribW = clamp(s * 0.045, 1.3, 4);
        const ribbon = [];
        const first = prints[0];
        ribbon.push(sampleCubic([star.x, star.y + star.r * 0.6], [star.x + s * 0.25, star.y + (first.pinY - star.y) * 0.4],
            [first.pinX - s * 0.25, first.pinY - (first.pinY - star.y) * 0.3], [first.pinX, first.pinY]));
        for (let i = 1; i < N; i++) {
            const a = prints[i - 1], b = prints[i];
            if (a.row === b.row) {
                const sag = 0.2 * s, mx = (a.pinX + b.pinX) / 2;
                ribbon.push(sampleCubic([a.pinX, a.pinY], [lerp(a.pinX, mx, 0.67), a.pinY + sag * 1.33], [lerp(b.pinX, mx, 0.67), b.pinY + sag * 1.33], [b.pinX, b.pinY]));
            } else {
                // Cambio fila: il nastro scende lungo il fianco dell'albero con una piccola curva.
                const side = Math.sign(a.pinX - cx) || -1, out = 0.3 * s;
                ribbon.push(sampleCubic([a.pinX, a.pinY], [a.pinX + side * out, a.pinY + s * 0.1],
                    [b.pinX + side * out * 1.1, b.pinY - s * 0.35], [b.pinX, b.pinY]));
            }
        }
        const z = prints[N - 1];
        const lidTop = floorY - gw * 0.73;
        const zs = Math.sign(z.pinX - cx) || 1;
        ribbon.push(sampleCubic([z.pinX, z.pinY], [z.pinX + zs * s * 0.5, z.pinY + s * 0.3],
            [cx + zs * gw * 0.9, lidTop - gw * 0.6], [cx, lidTop + 1]));
        // Il nastro passa dal posto del video (vuoto fino alla fine) e scende al pacchetto.
        const tp = EV.toPacket, tm = tp[0] + 0.42;
        ribbon.forEach(function (seg, i) {
            seg.p = i < N ? prints[i] : null;
            if (seg.p && seg.p.video) { seg.fixed = true; seg.t0 = tp[0]; seg.t1 = tm; }
            if (!seg.p) { seg.fixed = true; seg.t0 = V ? tm - 0.04 : tp[0]; seg.t1 = tp[1]; }
        });

        // Dove stanno le foto in grande.
        const mt = Math.max(titleBottom + 16, H * 0.08), mb = bandH + 14;
        const show = wide
            ? { cx: colX / 2 + 4, cy: (mt + H - mb) / 2, maxW: colX - 56, maxH: H - mt - mb }
            : { cx: W / 2, cy: top + availH * 0.47, maxW: Math.min(W - 32, 940), maxH: availH * 0.62 };
        // Il video degli auguri: più grande, al centro del palco (l'albero è completo, dietro; il lettore sparisce).
        const showV = wide
            ? { cx: W / 2, cy: H * 0.5, maxW: Math.min(W * 0.72, 1120), maxH: H - 2 * Math.max(mt - 4, 40) }
            : { cx: W / 2, cy: top + availH * 0.5, maxW: Math.min(W - 20, 940), maxH: availH * 0.86 };

        layoutKey++;
        return {
            W, H, top, bottom, wide, s, m, box, tiers: tierShapes, gifts, giftUnit: g, trunk, star, ribbon, ribW, show, showV,
            packet: { cx, floorY, gw, bodyW, bodyH }, rows: res.rows, key: layoutKey
        };
    }

    // Scala (px per mm) e posizione del nodo del fiocco della foto in grande.
    function cardScale(p) {
        const a = p.video ? L.showV : L.show;
        return Math.min(a.maxW / p.tw, a.maxH / (BOW_TOP + HANG + p.th));
    }
    function cardPin(p, S) {
        const a = p.video ? L.showV : L.show;
        return [a.cx, a.cy - (HANG + p.th - BOW_TOP) / 2 * S];
    }

    function sampleCubic(p0, p1, p2, p3) {
        const est = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) + Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) + Math.hypot(p3[0] - p2[0], p3[1] - p2[1]);
        const n = Math.max(8, Math.ceil(est / 3));
        const pts = [], Ls = [0];
        for (let k = 0; k <= n; k++) {
            const u = k / n, v = 1 - u;
            pts.push([v * v * v * p0[0] + 3 * v * v * u * p1[0] + 3 * v * u * u * p2[0] + u * u * u * p3[0],
                v * v * v * p0[1] + 3 * v * v * u * p1[1] + 3 * v * u * u * p2[1] + u * u * u * p3[1]]);
            if (k) Ls.push(Ls[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]));
        }
        return { pts, L: Ls, len: Ls[n] };
    }

    function strokePartial(g, seg, p, w, col) {
        if (p <= 0) return;
        const target = seg.len * clamp(p);
        g.beginPath();
        g.moveTo(seg.pts[0][0], seg.pts[0][1]);
        let k = 1;
        for (; k < seg.pts.length && seg.L[k] <= target; k++) g.lineTo(seg.pts[k][0], seg.pts[k][1]);
        if (k < seg.pts.length) {
            const u = (target - seg.L[k - 1]) / (seg.L[k] - seg.L[k - 1] || 1);
            g.lineTo(lerp(seg.pts[k - 1][0], seg.pts[k][0], u), lerp(seg.pts[k - 1][1], seg.pts[k][1], u));
        }
        g.strokeStyle = col; g.lineWidth = w; g.lineCap = "round"; g.lineJoin = "round";
        g.stroke();
    }

    /* ---------- livelli pre-disegnati ---------- */

    let treeLayer = null;

    function offscreen(w, h) {
        const c = document.createElement("canvas");
        c.width = Math.max(1, Math.ceil(w * dpr));
        c.height = Math.max(1, Math.ceil(h * dpr));
        const g = c.getContext("2d");
        g.scale(dpr, dpr);
        g.imageSmoothingEnabled = true;
        if ("imageSmoothingQuality" in g) g.imageSmoothingQuality = "high";
        return { c, g };
    }

    function drawTier(g, tr) {
        if (tr.shadow) {
            g.save(); g.translate(0, Math.max(1.5, L.s * 0.07)); g.fillStyle = C.greenDeep; g.fill(tr.path); g.restore();
        }
        g.fillStyle = C.green; g.fill(tr.path);
        g.save(); g.clip(tr.path); g.fillStyle = C.mustard;
        for (const sp of tr.sparkles) g.fill(sp.p);
        g.restore();
    }

    function drawGifts(g, which) {
        const P0 = L.packet, u = L.giftUnit;
        g.save(); g.translate(P0.cx, P0.floorY); g.scale(u, u);
        drawOps(g, which === "back" ? L.gifts.back : L.gifts.front);
        g.restore();
    }

    function drawTrunk(g) {
        const t = L.trunk;
        g.fillStyle = C.trunk;
        g.fillRect(t.x, t.y, t.w, t.h);
    }

    function buildTreeLayer() {
        const o = offscreen(L.W, L.H);
        drawTrunk(o.g);
        for (let k = L.tiers.length - 1; k >= 0; k--) drawTier(o.g, L.tiers[k]);
        drawGifts(o.g, "back");
        drawGifts(o.g, "front");
        treeLayer = o.c;
    }

    // Disegna la stampa in coordinate locali (mm, origine nel nodo del fiocco): ombra, carta, foto
    // (per il video la copertina con il simbolo "play").
    function drawPrintShape(g, p, img, shadow) {
        g.save();
        if (shadow) {
            g.shadowColor = "rgba(10, 30, 20, " + shadow.a + ")";
            g.shadowBlur = shadow.blur * dpr; g.shadowOffsetY = shadow.oy * dpr; g.shadowOffsetX = 0;
        }
        g.fillStyle = C.card; g.fill(p.outer);
        g.restore();
        if (img) {
            g.save(); g.clip(p.inner);
            const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
            g.drawImage(img, p.crop.sx * iw, p.crop.sy * ih, p.crop.sw * iw, p.crop.sh * ih,
                -p.pw / 2 - 0.3, HANG + BORDER - 0.3, p.pw + 0.6, p.ph + 0.6);
            g.restore();
        } else {
            g.fillStyle = "#e9dfca"; g.fill(p.inner);
        }
        if (p.video) drawPlayBadge(g, p, 1);
    }

    function drawPlayBadge(g, p, alpha) {
        const r = Math.min(p.pw, p.ph) * 0.15, cy = HANG + BORDER + p.ph / 2;
        g.save();
        g.globalAlpha *= alpha;
        g.fillStyle = "rgba(14, 74, 55, 0.82)";
        g.beginPath(); g.arc(0, cy, r, 0, Math.PI * 2); g.fill();
        g.fillStyle = C.card;
        g.beginPath(); g.moveTo(-r * 0.32, cy - r * 0.48); g.lineTo(r * 0.52, cy); g.lineTo(-r * 0.32, cy + r * 0.48); g.closePath(); g.fill();
        g.restore();
    }

    // Il video si vede dal vero: l'elemento <video> sta sotto il disegno, proprio dietro la foto in grande,
    // e qui il disegno gli apre una finestra (coordinate in mm, come sopra). Sui telefoni un video nascosto
    // suona ma non dà i fotogrammi da ridisegnare, così restava la copertina col simbolo "play".
    function drawVideoWindow(g, p, alpha) {
        if (!videoEl || videoEl.readyState < 2 || alpha <= 0) return;
        g.save();
        g.globalAlpha *= alpha;
        g.globalCompositeOperation = "destination-out";
        g.fill(p.inner);
        g.restore();
    }

    // Mette l'elemento <video> dietro la foto in grande (x, y: nodo del fiocco in pixel del palco),
    // o lo nasconde (b nullo). Si aggiorna solo quando cambia qualcosa.
    let videoSpot = null, videoSpotKey = "";
    function placeVideo(b) {
        if (!videoEl || !V) return;
        const key = b ? [b.x, b.y, b.sc, b.ang * 100].map((v) => v.toFixed(2)).join() : "";
        if (key === videoSpotKey) return;
        videoSpotKey = key;
        const st = videoEl.style;
        videoEl.classList.toggle("is-placed", Boolean(b));
        if (!b) { st.width = ""; st.height = ""; st.transform = ""; return; }
        const px = (v) => v.toFixed(2) + "px";
        st.width = px((V.pw + 0.6) * b.sc);
        st.height = px((V.ph + 0.6) * b.sc);
        st.transform = "translate(" + px(b.x) + "," + px(b.y) + ") rotate(" + b.ang.toFixed(5) + "rad) translate(" +
            px((-V.pw / 2 - 0.3) * b.sc) + "," + px((HANG + BORDER - 0.3) * b.sc) + ")";
    }

    // Fiocco disegnato a parte: in proporzione è più piccolo quando la foto è in grande
    // (1 sull'albero, circa la metà in grande) e scende verso la foto, così le code la toccano.
    function drawBow(g, p, scale) {
        const fb = Math.min(1, Math.pow(L.m / scale, 0.3));
        g.scale(scale, scale);
        g.translate(0, HANG * (1 - fb));
        g.scale(fb, fb);
        drawOps(g, p.bow);
    }

    /* ---------- cappelli di Babbo Natale (solo sulle foto che li hanno nei dati) ---------- */

    // Ogni cappello nei dati: x, y = centro del bordo di pelliccia (frazioni della foto), u = misura della testa
    // (frazione della larghezza), r = inclinazione della testa (gradi), f = lato della punta (1 destra, -1 sinistra),
    // h = altezza. Si disegnano in unità u, con l'origine al centro del bordo (misure in HAT, più sopra).

    // Contorno "di pelliccia": il poligono chiuso pts con piccole gobbe verso l'esterno.
    function fluffyPath(pts, bump, rr) {
        let cx = 0, cy = 0;
        pts.forEach((q) => { cx += q[0]; cy += q[1]; });
        cx /= pts.length; cy /= pts.length;
        const path = new Path2D();
        path.moveTo(pts[0][0], pts[0][1]);
        for (let k = 0; k < pts.length; k++) {
            const a = pts[k], b = pts[(k + 1) % pts.length];
            const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
            let nx = b[1] - a[1], ny = a[0] - b[0];
            const len = Math.hypot(nx, ny) || 1;
            nx /= len; ny /= len;
            if (nx * (mx - cx) + ny * (my - cy) < 0) { nx = -nx; ny = -ny; }
            const k2 = bump * (0.6 + 0.8 * rr());
            path.quadraticCurveTo(mx + nx * k2, my + ny * k2, b[0], b[1]);
        }
        path.closePath();
        return path;
    }

    // Bordo di pelliccia: una fascia arrotondata, un po' curva perché gira attorno alla testa.
    function brimPoints(rr) {
        const bw = HAT.bw, bt = HAT.bt, inner = bw - bt, pts = [];
        const n = Math.round(2 * inner / 0.2);
        const add = (x, y) => pts.push([x + (rr() - 0.5) * 0.05, y + (rr() - 0.5) * 0.05 + HAT.curve * (1 - (x / bw) * (x / bw))]);
        for (let k = 0; k < n; k++) add(-inner + 2 * inner * k / n, -bt);
        for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + Math.PI * k / 5; add(inner + bt * Math.cos(a), bt * Math.sin(a)); }
        for (let k = 0; k < n; k++) add(inner - 2 * inner * k / n, bt);
        for (let k = 0; k < 5; k++) { const a = Math.PI / 2 + Math.PI * k / 5; add(-inner + bt * Math.cos(a), bt * Math.sin(a)); }
        return pts;
    }

    function pomPoints(rr) {
        const pts = [];
        for (let k = 0; k < 10; k++) {
            const a = Math.PI * 2 * k / 10, r = HAT.pom * (0.93 + 0.1 * rr());
            pts.push([r * Math.cos(a), r * Math.sin(a)]);
        }
        return pts;
    }

    // Il corpo rosso: sale dal bordo, si piega in cima e la punta ricade di lato.
    // a = rotazione della parte che ricade attorno alla piega (positiva: la punta scende).
    function hatBody(hat, a) {
        const fl = hat.f, h = hat.h;
        const px = 0.12, py = -2.05 * h, ca = Math.cos(a), sa = Math.sin(a);
        const rot = (x, y) => [px + x * ca - y * sa, py + x * sa + y * ca];
        const T = rot(1.12, 0.78), c1 = rot(0.55, -0.12), c2 = rot(1.02, 0.25), u1 = rot(0.95, 0.82), u2 = rot(0.7, 0.62);
        const path = new Path2D();
        path.moveTo(-1.1 * fl, -0.1);
        path.bezierCurveTo(-1.02 * fl, -0.9 * h, -0.62 * fl, -1.95 * h, px * fl, py);
        path.bezierCurveTo(c1[0] * fl, c1[1], c2[0] * fl, c2[1], T[0] * fl, T[1]);
        path.bezierCurveTo(u1[0] * fl, u1[1], u2[0] * fl, u2[1], 0.72 * fl, -1.3 * h);
        path.bezierCurveTo(0.9 * fl, -0.85 * h, 1.08 * fl, -0.45 * h, 1.1 * fl, -0.1);
        path.closePath();
        const crease = new Path2D();
        crease.moveTo((px + 0.1) * fl, py + 0.14);
        crease.quadraticCurveTo(0.5 * fl, -1.58 * h, 0.72 * fl, -1.3 * h);
        return { path, crease, tip: [T[0] * fl, T[1]] };
    }

    // Prepara i cappelli di una foto: posizioni in "mm" della stampa e istanti di arrivo.
    function setupHats(p, list) {
        const rr = mulberry32(1225);
        const c = p.crop;
        const hats = list.map(function (h) {
            return {
                X: -p.pw / 2 + (h.x - c.sx) / c.sw * p.pw,
                Y: HANG + BORDER + (h.y - c.sy) / c.sh * p.ph,
                U: h.u / c.sw * p.pw,
                r: rad(h.r || 0), f: h.f < 0 ? -1 : 1, h: h.h || 1,
                brim: fluffyPath(brimPoints(rr), 0.1, rr), pom: fluffyPath(pomPoints(rr), 0.09, rr)
            };
        });
        // Cadono da sinistra a destra (con un po' di disordine) tra il terzo e il sesto beat della foto.
        const order = hats.map((h) => ({ h, k: h.X + (rr() - 0.5) * p.pw * 0.08 })).sort((a, b) => a.k - b.k);
        const n = Math.max(1, order.length - 1);
        order.forEach(function (o, k) { o.h.land = p.t0 + (3 + 3 * k / n) * BEAT; });
        p.hatsIn = p.t0 + 3 * BEAT - HAT.fall;
        // Si disegnano dal fondo (teste più in alto) al primo piano.
        return hats.sort((a, b) => a.Y - b.Y);
    }

    // Stato di un cappello al tempo t: cade, si schiaccia un attimo sulla testa, poi la punta dondola a tempo.
    // Sull'accordo finale (se la foto è ancora in grande) tutti fanno un saltino, poi si calmano: il beat è finito.
    function hatState(p, hat, t, still) {
        if (still) return { alpha: 1, dy: 0, sq: 0, a: 0, shadow: 1 };
        if (state.rm) {
            const u = prog(t, p.hatsIn, p.hatsIn + 0.4);
            return u > 0 ? { alpha: u, dy: 0, sq: 0, a: 0, shadow: 1 } : null;
        }
        const s = t - hat.land;
        if (s < -HAT.fall) return null;
        if (s < 0) {
            const u = 1 + s / HAT.fall;
            return { alpha: clamp(u / 0.3), dy: -2.6 * (1 - u * u), sq: -0.06 * (1 - u), a: -0.35 * (1 - u), shadow: u * u };
        }
        const fc = EV.finalChord;
        const calm = t < fc ? 1 : Math.exp(-(t - fc) / 0.9);
        const sway = 0.09 * Math.cos(Math.PI * (t - p.t0) / BEAT) * (1 - Math.exp(-s / 0.4)) * calm;
        let dy = 0;
        let sq = 0.15 * Math.exp(-s / 0.08) * Math.cos(2 * Math.PI * s / 0.24);
        let a = 0.32 * Math.exp(-s / 0.28) * Math.sin(2 * Math.PI * s / 0.5) + sway;
        const k = t - fc;
        if (k > 0 && hat.land < fc - 0.3) {
            if (k < 0.34) {
                const j = Math.sin(Math.PI * k / 0.34);
                dy = -0.7 * j; a -= 0.25 * j; sq -= 0.05 * j;
            } else {
                const q = k - 0.34;
                sq += 0.13 * Math.exp(-q / 0.08) * Math.cos(2 * Math.PI * q / 0.24);
                a += 0.3 * Math.exp(-q / 0.35) * Math.sin(2 * Math.PI * q / 0.55);
            }
        }
        return { alpha: 1, dy, sq, a, shadow: clamp(1 + dy) };
    }

    function drawHat(g, hat, st) {
        g.save();
        g.translate(hat.X, hat.Y);
        g.rotate(hat.r);
        g.scale(hat.U, hat.U);
        g.globalAlpha *= st.alpha;
        // Ombra morbida sulla fronte, sotto il bordo.
        if (st.shadow > 0) {
            g.save();
            g.globalAlpha *= st.shadow;
            g.translate(0, HAT.bt + HAT.curve * 0.7);
            g.scale(1.2, 0.3);
            const sh = g.createRadialGradient(0, 0, 0, 0, 0, 1);
            sh.addColorStop(0, "rgba(45, 18, 8, 0.45)"); sh.addColorStop(1, "rgba(45, 18, 8, 0)");
            g.fillStyle = sh;
            g.beginPath(); g.arc(0, 0, 1, 0, Math.PI * 2); g.fill();
            g.restore();
        }
        g.translate(0, st.dy + HAT.bt);
        g.scale(1 + st.sq * 0.5, 1 - st.sq);
        g.translate(0, -HAT.bt);
        const b = hatBody(hat, st.a);
        const red = g.createLinearGradient(-1.2, 0, 1.4, 0);
        red.addColorStop(0, "#f04a2c"); red.addColorStop(0.5, "#d9291a"); red.addColorStop(1, "#a9180d");
        g.fillStyle = red; g.fill(b.path);
        g.lineJoin = "round"; g.lineCap = "round";
        g.lineWidth = 0.09; g.strokeStyle = "rgba(120, 16, 8, 0.45)"; g.stroke(b.crease);
        g.lineWidth = 0.05; g.strokeStyle = "rgba(100, 14, 6, 0.6)"; g.stroke(b.path);
        const fur = (y0, y1) => {
            const gr = g.createLinearGradient(0, y0, 0, y1);
            gr.addColorStop(0, "#fffdf7"); gr.addColorStop(0.55, "#f6efe2"); gr.addColorStop(1, "#d9ccb6");
            return gr;
        };
        g.save();
        g.translate(b.tip[0], b.tip[1]);
        g.fillStyle = fur(-HAT.pom, HAT.pom); g.fill(hat.pom);
        g.lineWidth = 0.04; g.strokeStyle = "rgba(110, 90, 70, 0.4)"; g.stroke(hat.pom);
        g.restore();
        g.fillStyle = fur(-HAT.bt, HAT.bt + HAT.curve); g.fill(hat.brim);
        g.lineWidth = 0.04; g.strokeStyle = "rgba(110, 90, 70, 0.4)"; g.stroke(hat.brim);
        g.restore();
    }

    // Cappelli sulla foto, in coordinate locali della stampa (mm); still: tutti già in testa, fermi.
    function drawHats(g, p, t, still) {
        if (!p.hats) return;
        g.save();
        g.clip(p.inner);
        for (const hat of p.hats) {
            const st = hatState(p, hat, t, still);
            if (st) drawHat(g, hat, st);
        }
        g.restore();
    }

    // Foto appesa all'albero, pre-disegnata.
    function buildSprite(p) {
        if (!p.thumb || !L) return;
        const m = L.m;
        const padX = 9, padTop = 12, padBottom = 12;
        const w = p.tw + 2 * padX, h = HANG + p.th + padTop + padBottom;
        const o = offscreen(w * m, h * m);
        o.g.scale(m, m);
        o.g.translate(padX + p.tw / 2, padTop);
        drawPrintShape(o.g, p, p.thumb, { blur: 3.4 * m, oy: 1.8 * m, a: 0.34 });
        drawHats(o.g, p, 0, true);
        p.sprite ={ c: o.c, x: -(padX + p.tw / 2) * m, y: -padTop * m, w: w * m, h: h * m };
    }

    // Foto in grande, pre-disegnata alla sua misura (con l'immagine migliore disponibile).
    function buildCard(p) {
        const img = p.cardImg || p.thumb;
        if (!img || !L) return;
        const S = cardScale(p);
        const padX = 34, padTop = BOW_TOP * S + 10, padBottom = 44;
        const w = p.tw * S + 2 * padX, h = (HANG + p.th) * S + padTop + padBottom;
        const o = offscreen(w, h);
        o.g.translate(padX + p.tw * S / 2, padTop);
        o.g.scale(S, S);
        drawPrintShape(o.g, p, img, { blur: 22, oy: 10, a: 0.3 });
        p.card = { c: o.c, x: -(padX + p.tw * S / 2), y: -padTop, w, h, S, img, key: L.key };
    }

    function cardFresh(p) {
        const c = p.card;
        return c && c.key === L.key && c.img === (p.cardImg || p.thumb);
    }

    /* ---------- disegno della scena al tempo t ---------- */

    function tierPop(k) {
        // Dal basso verso l'alto, un piano per ogni beat del primo attacco.
        return BARS[0] + (L.tiers.length - 1 - k) * BEAT;
    }
    const starTime = () => BARS[0] + L.tiers.length * BEAT;

    function drawTree(g, t) {
        const intro = t < starTime() + 0.05;
        if (!intro) { g.drawImage(treeLayer, 0, 0, L.W, L.H); return; }
        const rm = state.rm;
        const pop = (u) => rm ? 1 : easeOutBack(u);
        const t0 = tierPop(L.tiers.length - 1);
        const a0 = pop(prog(t, t0, t0 + 0.4));
        const fade = (tp) => clamp((t - tp) / (rm ? 0.3 : 0.15));
        if (t >= t0) {
            g.save(); g.globalAlpha = fade(t0);
            const sc = 0.9 + 0.1 * a0;
            g.translate(L.box.cx, L.packet.floorY); g.scale(sc, sc); g.translate(-L.box.cx, -L.packet.floorY);
            drawTrunk(g);
            g.restore();
        }
        for (let k = L.tiers.length - 1; k >= 0; k--) {
            const tp = tierPop(k);
            if (t < tp) continue;
            const tr = L.tiers[k];
            const sc = 0.88 + 0.12 * pop(prog(t, tp, tp + 0.38));
            g.save(); g.globalAlpha = fade(tp);
            g.translate(L.box.cx, tr.y1); g.scale(sc, sc); g.translate(-L.box.cx, -tr.y1);
            drawTier(g, tr);
            g.restore();
        }
        if (t >= t0) {
            g.save(); g.globalAlpha = fade(t0);
            g.translate(L.box.cx, L.packet.floorY); g.scale(0.9 + 0.1 * a0, 0.9 + 0.1 * a0); g.translate(-L.box.cx, -L.packet.floorY);
            drawGifts(g, "back"); drawGifts(g, "front");
            g.restore();
        }
    }

    function drawStar(g, t) {
        const ts = starTime();
        if (t < ts) return;
        const rm = state.rm;
        const S = L.star;
        const u = t - ts;
        const on = t >= EV.finalChord;
        const ua = Math.max(0, t - EV.finalChord);
        let sc = rm ? 1 : easeOutBack(clamp(u / 0.4));
        if (on && !rm) sc *= 1 + 0.25 * Math.exp(-ua / 0.22) * Math.cos(ua * 9);
        g.save(); g.translate(S.x, S.y);
        if (rm) g.globalAlpha = clamp(u / 0.3);
        // Raggi: un breve scintillio quando compare; fissi quando si accende.
        const rayA = on ? clamp(ua / 0.35) : rm ? 0 : Math.exp(-u / 0.35) * clamp(u / 0.1);
        if (rayA > 0.01) {
            g.save(); g.globalAlpha *= rayA;
            g.strokeStyle = C.mustard; g.lineCap = "round"; g.lineWidth = S.r * 0.2;
            const len = on ? S.r * 0.85 : S.r * 0.6;
            for (let k = 0; k < 10; k++) {
                const a = k / 10 * Math.PI * 2 + Math.PI / 10;
                const r0 = S.r * 1.3, r1 = r0 + len * (k % 2 ? 0.6 : 1);
                g.beginPath(); g.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); g.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); g.stroke();
            }
            g.restore();
        }
        if (on) {
            const gr = g.createRadialGradient(0, 0, S.r * 0.4, 0, 0, S.r * 3.4);
            gr.addColorStop(0, "rgba(255, 214, 120, 0.6)");
            gr.addColorStop(1, "rgba(255, 214, 120, 0)");
            g.save(); g.globalAlpha *= clamp(ua / 0.4); g.fillStyle = gr;
            g.beginPath(); g.arc(0, 0, S.r * 3.4, 0, Math.PI * 2); g.fill();
            g.restore();
        }
        g.scale(sc, sc);
        g.beginPath();
        for (let k = 0; k < 10; k++) {
            const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? S.r * 0.46 : S.r;
            g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
        }
        g.closePath();
        g.fillStyle = on ? C.mustardLight : C.mustard; g.fill();
        g.strokeStyle = g.fillStyle; g.lineWidth = S.r * 0.12; g.lineJoin = "round"; g.stroke();
        g.restore();
    }

    // Dopo l'accordo finale le stelline si accendono con un'onda dall'alto in basso, poi restano accese.
    function drawSparkleWave(g, t) {
        const ua = t - EV.finalChord;
        if (ua < 0) return;
        const span = L.box.bottom - L.box.top;
        for (const tr of L.tiers) {
            g.save(); g.clip(tr.path); g.fillStyle = C.mustardLight;
            for (const sp of tr.sparkles) {
                const a = clamp((ua - 0.15 - 1.4 * (sp.y - L.box.top) / span) / 0.5);
                if (a <= 0) continue;
                g.globalAlpha = a; g.fill(sp.p);
            }
            g.restore();
        }
        g.globalAlpha = 1;
    }

    // Appena appesa, la foto oscilla un poco e si ferma (meno di un secondo).
    function swingAngle(p, u) {
        return p.rest - SWING * Math.exp(-u / 0.3) * Math.cos(2 * Math.PI * 1.6 * u);
    }

    // vAlpha: quanto si vede il fotogramma del video al posto della copertina (solo per il video).
    // t: tempo della scena, per i cappelli che si muovono sulla foto in grande.
    function drawSprite(g, p, scale, vAlpha, t) {
        g.save();
        if (scale > L.m * 2.2 && p.card) {
            const k = scale / p.card.S;
            g.scale(k, k);
            g.drawImage(p.card.c, p.card.x, p.card.y, p.card.w, p.card.h);
            if (p.hats) { g.scale(p.card.S, p.card.S); drawHats(g, p, t, t === undefined); }
        } else if (p.sprite) {
            const k = scale / L.m;
            g.scale(k, k);
            g.drawImage(p.sprite.c, p.sprite.x, p.sprite.y, p.sprite.w, p.sprite.h);
        } else {
            g.scale(scale, scale);
            drawPrintShape(g, p, p.thumb, null);
            drawHats(g, p, t, t === undefined);
        }
        g.restore();
        if (vAlpha > 0) {
            g.save(); g.scale(scale, scale); drawVideoWindow(g, p, vAlpha); g.restore();
        }
        drawBow(g, p, scale);
    }

    function drawPrints(g, t) {
        const rm = state.rm;
        for (const p of prints) {
            const t0 = hangTime(p);
            if (t < t0) continue;
            const u = t - t0;
            g.save();
            if (rm) g.globalAlpha = clamp(u / 0.45);
            g.translate(p.pinX, p.pinY);
            g.rotate(rm || u > 2.5 ? p.rest : swingAngle(p, u));
            drawSprite(g, p, L.m);
            g.restore();
        }
    }

    // La foto in grande: entra, resta ferma, poi vola al suo posto sull'albero.
    // La successiva entra quando la precedente è già arrivata (e le si disegna sopra).
    function drawCards(g, t) {
        const rm = state.rm;
        for (let k = 0; k < N; k++) {
            const p = prints[k];
            if (t < p.in0 || t >= (rm ? p.fly0 + 0.45 : p.land)) continue;
            if (!cardFresh(p)) buildCard(p);
            const S = cardScale(p);
            const A = cardPin(p, S);
            let x = A[0], y = A[1], sc = S, ang = p.tilt, alpha = 1;
            if (t < p.in1) {
                const e = easeOut(prog(t, p.in0, p.in1));
                alpha = clamp((t - p.in0) / (p.i === 0 ? 0.3 : (p.in1 - p.in0) * 0.7));
                if (!rm) {
                    y -= (1 - e) * clamp(S * 4, 8, 18);
                    ang = p.tilt + (1 - e) * rad(p.i % 2 ? -1.6 : 1.6);
                }
            }
            if (t >= p.fly0) {
                if (rm) {
                    alpha = 1 - prog(t, p.fly0, p.fly0 + 0.45);
                } else {
                    const u = easeIO(prog(t, p.fly0, p.land)), v = 1 - u;
                    const B = [p.pinX, p.pinY];
                    const dist = Math.hypot(B[0] - A[0], B[1] - A[1]);
                    const ctl = [(A[0] + B[0]) / 2, Math.min(A[1], B[1]) - 0.1 * dist];
                    x = v * v * A[0] + 2 * v * u * ctl[0] + u * u * B[0];
                    y = v * v * A[1] + 2 * v * u * ctl[1] + u * u * B[1];
                    sc = Math.exp(lerp(Math.log(S), Math.log(L.m), u));
                    ang = lerp(p.tilt, p.rest - SWING, u);
                }
            }
            if (alpha <= 0) continue;
            // Video: l'elemento sta dietro la foto ferma (coperta, finché non si apre la finestra);
            // la finestra mostra il video dalla partenza alla fine, poi torna la copertina prima del volo.
            if (p.video && t >= p.in1 && t < p.fly0) videoSpot = { x, y, sc, ang };
            const vAlpha = p.video && state.vOn && t >= p.vStart ? 1 - prog(t, p.vEnd, p.vEnd + 0.35) : 0;
            g.save();
            g.globalAlpha = alpha;
            g.translate(x, y);
            g.rotate(ang);
            drawSprite(g, p, sc, vAlpha, t);
            g.restore();
        }
    }

    function drawRibbon(g, t) {
        const rm = state.rm;
        for (const seg of L.ribbon) {
            let t0 = seg.t0, t1 = seg.t1;
            if (seg.p && !seg.fixed) {
                if (rm) { t0 = hangTime(seg.p); t1 = t0 + 0.45; } else { t0 = seg.p.land - 0.5; t1 = seg.p.land + 0.02; }
            }
            const u = prog(t, t0, t1);
            if (u <= 0) continue;
            if (rm) {
                g.save(); g.globalAlpha = u; strokePartial(g, seg, 1, L.ribW, C.mustard); g.restore();
            } else {
                strokePartial(g, seg, easeIO(u), L.ribW, C.mustard);
            }
        }
    }

    // Pacchetto: geometria come in pagina (gw = larghezza del coperchio).
    function drawPacket(g, t, geo) {
        const rm = state.rm;
        const gw = geo.gw, cx = geo.cx, floorY = geo.floorY;
        const bodyW = gw * 0.88, bs = bodyW / 200;
        g.save();
        g.translate(cx - bodyW / 2, floorY - 132 * bs);
        g.scale(bs, bs);
        g.save(); g.shadowColor = "rgba(14, 74, 55, 0.22)"; g.shadowBlur = 10 * bs * dpr; g.shadowOffsetY = 4 * bs * dpr;
        g.fillStyle = C.red; g.fill(PK.body); g.restore();
        const pat = packetPattern();
        if (pat) { g.globalAlpha = 0.55; g.fillStyle = pat; g.fill(PK.body); g.globalAlpha = 1; }
        g.globalAlpha = 0.45; g.fillStyle = C.redDark; g.fill(PK.bodyBand); g.globalAlpha = 1;
        // Nastro verticale che si richiude alla fine.
        const band = geo.closed ? 1 : easeIO(prog(t, EV.toPacket[1] - 0.05, EV.toPacket[1] + 0.3));
        if (band > 0) {
            g.fillStyle = C.mustard;
            g.fillRect(PK.bodyRibbon.x, 0, PK.bodyRibbon.w, 132 * band);
        }
        g.restore();

        // Coperchio: torna al suo posto prima del fiocco.
        const lu = geo.closed ? 1 : prog(t, EV.lid, EV.lid + 0.42);
        if (lu > 0) {
            const ls = gw / 220;
            const fall = rm ? 0 : (1 - bounce(lu)) * -gw * 0.55;
            g.save();
            g.globalAlpha = clamp(lu / (rm ? 1 : 0.25));
            g.translate(cx - gw / 2, floorY - gw * 0.55 - 40 * ls + fall);
            g.scale(ls, ls);
            g.fillStyle = C.red; g.fill(PK.lid);
            g.fillStyle = C.redDark; g.fill(PK.lidBand);
            if (band > 0) { g.fillStyle = C.mustard; g.fillRect(PK.lidRibbon.x, 0, PK.lidRibbon.w, 40 * clamp(band * 3)); }
            g.restore();
        }
        // Fiocco.
        const bu = geo.closed ? 1 : prog(t, EV.bow - 0.04, EV.bow + 0.34);
        if (bu > 0) {
            const bsc = gw * 0.46 / 80 * (rm ? 1 : 0.2 + 0.8 * easeOutBack(bu));
            g.save();
            if (rm) g.globalAlpha = bu;
            g.translate(cx, floorY - gw * 0.559 - gw * 0.46 * 0.75 / 2);
            g.scale(bsc, bsc);
            g.strokeStyle = C.mustard; g.lineWidth = 5.4; g.lineCap = "round"; g.lineJoin = "round";
            g.stroke(PK.bowLoops);
            g.fillStyle = C.mustard; g.beginPath(); g.arc(0, 0, 4.2, 0, Math.PI * 2); g.fill();
            g.restore();
        }
    }

    function bounce(u) {
        if (u < 0.6) return easeIO(u / 0.6);
        const v = (u - 0.6) / 0.4;
        return 1 - 0.08 * Math.sin(v * Math.PI) * (1 - v);
    }

    let handover = null;     // { from: {cx, floorY, gw}, start, dur }

    function packetGeo(t, now) {
        const fin = { cx: L.packet.cx, floorY: L.packet.floorY, gw: L.packet.gw };
        if (state.closedPacket) fin.closed = true;
        if (!handover) return fin;
        const u = clamp((now - handover.start) / handover.dur);
        if (u >= 1) { handover = null; return fin; }
        const e = easeIO(u);
        return {
            cx: lerp(handover.from.cx, fin.cx, e),
            floorY: lerp(handover.from.floorY, fin.floorY, e),
            gw: Math.exp(lerp(Math.log(handover.from.gw), Math.log(fin.gw), e))
        };
    }

    function render(t, now) {
        if (!L) return;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, L.W, L.H);
        const geo = packetGeo(t, now);
        if (t >= tierPop(L.tiers.length - 1)) drawTree(ctx, t);
        drawSparkleWave(ctx, t);
        drawRibbon(ctx, t);
        drawStar(ctx, t);
        drawPrints(ctx, t);
        drawPacket(ctx, t, geo);
        videoSpot = null;
        drawCards(ctx, t);
        placeVideo(videoSpot);
    }

    // Prepara in anticipo (una per fotogramma) la prossima foto in grande, per non perdere fotogrammi.
    function prepareCards(t) {
        if (!L) return;
        for (const p of prints) {
            if (t > p.in0 - 2.5 && t < p.land && !cardFresh(p) && (p.cardImg || p.thumb)) { buildCard(p); return; }
        }
    }

    /* ---------- tempo: l'audio guida tutto ---------- */

    const state = {
        mode: "off",          // off | audio | wall | still
        rm: false,            // movimento ridotto
        lastA: -1, lastP: 0, lastT: 0,
        wallStart: 0, wallPausedAt: null,
        endedAt: null, still: 0,
        closedPacket: false,
        // Video degli auguri: partito, finito (istante), ultimi tempi letti.
        vOn: false, vEndedAt: null, lastVA: -1, lastVP: 0, lastVT: 0,
        running: false, raf: 0, uiKey: "", debug: false
    };

    function sceneTime(now) {
        if (state.mode === "still") return state.still;
        if (state.vOn) {
            // Durante il video comanda il suo tempo (fermo se si ferma o carica).
            if (state.vEndedAt !== null) return V.vEnd + (now - state.vEndedAt) / 1000;
            const a = videoEl.currentTime || 0;
            if (videoEl.paused || videoEl.readyState < 3) { state.lastVT = V.vStart + a; state.lastVA = a; state.lastVP = now; return state.lastVT; }
            if (a !== state.lastVA) { state.lastVA = a; state.lastVP = now; }
            const tv = Math.max(state.lastVT, V.vStart + a + Math.min(0.25, (now - state.lastVP) / 1000));
            state.lastVT = Math.min(tv, V.vEnd);
            return state.lastVT;
        }
        if (state.mode === "wall") {
            const ref = state.wallPausedAt !== null ? state.wallPausedAt : now;
            return (ref - state.wallStart) / 1000;
        }
        if (state.mode !== "audio") return 0;
        if (state.endedAt !== null) return Math.max(state.lastT, EV.musicEnd) + (now - state.endedAt) / 1000;
        const a = audio.currentTime || 0;
        if (audio.paused) { state.lastT = a; return a; }
        if (a !== state.lastA) { state.lastA = a; state.lastP = now; }
        const t = Math.max(state.lastT, a + Math.min(0.25, (now - state.lastP) / 1000));
        state.lastT = t;
        return t;
    }

    function updateUI(t) {
        const still = state.mode === "still" && !state.debug;
        const done = still || t >= EV.end;
        // Il saluto: con il video arriva quando il video si è appeso all'albero, senza video sull'accordo finale.
        const final = still || (V ? t >= hangTime(V) : t >= EV.finalChord + 0.1);
        // Da quando entra il video degli auguri il lettore audio si fa da parte.
        const inVideo = Boolean(V) && !still && t >= V.in0 && !done;
        const key = [final, done, inVideo, prints.reduce((n, p) => n + (t >= hangTime(p) ? 1 : 0), 0)].join("|");
        if (key === state.uiKey) return;
        state.uiKey = key;
        stage.classList.toggle("is-final", final);
        stage.classList.toggle("is-done", done);
        stage.classList.toggle("is-video", inVideo);
        prints.forEach(function (p) {
            if (!p.link) return;
            const on = t >= hangTime(p) || still;
            p.link.classList.toggle("is-on", on);
            p.link.tabIndex = on ? 0 : -1;
        });
        setToggle();
    }

    const LABELS = { pause: "Pausa", play: "Riprendi", replay: "Riascolta", unmute: "Attiva l'audio" };

    function setToggle() {
        if (!toggle) return;
        let s = "replay";
        const audioOn = audio && (state.mode === "audio" || state.mode === "still") && state.endedAt === null && !audio.ended;
        if (state.vOn) {
            // Video: pausa e ripresa; se il browser l'ha fatto partire muto, il pulsante offre l'audio.
            if (state.vEndedAt === null && !videoEl.ended) s = videoEl.paused ? "play" : videoEl.muted ? "unmute" : "pause";
        }
        else if (state.mode === "audio" && audioOn) s = audio.paused ? "play" : "pause";
        else if (state.mode === "still" && audioOn && !audio.paused) s = "pause";
        else if (state.mode === "wall" && sceneTime(performance.now()) < EV.musicEnd - 1) s = "unmute";
        toggle.setAttribute("data-state", s);
        // Video fermo o muto: il lettore torna visibile per il tocco che serve.
        stage.classList.toggle("needs-tap", state.vOn && (s === "play" || s === "unmute"));
        toggle.setAttribute("aria-label", LABELS[s]);
        if (toggleLabel) toggleLabel.textContent = LABELS[s];
        stage.classList.toggle("is-muted", s === "unmute");
        syncLock();
    }

    /* ---------- pagina ferma sul palco mentre l'animazione va ---------- */

    // Durante l'animazione si nascondono intestazione e piè di pagina e lo scorrimento si blocca:
    // tutto in una schermata. In pausa e alla fine la pagina torna a scorrere (fino al piè di pagina).
    let locked = false;
    function isPaused() {
        if (state.vOn) return state.vEndedAt === null && videoEl.paused;
        return state.mode === "audio" && audio.paused && state.endedAt === null;
    }
    function syncLock() {
        const t = state.running ? sceneTime(performance.now()) : 0;
        const on = state.running && (state.mode === "audio" || state.mode === "wall") && !state.debug &&
            root.classList.contains("is-open") && !isPaused() && t < EV.end;
        if (on === locked) return;
        locked = on;
        root.classList.toggle("tree-lock", on);
        // Il palco resta fermo dov'è: in cima allo schermo.
        const top = on ? 0 : section.getBoundingClientRect().top + window.pageYOffset;
        window.scrollTo(0, top);
    }

    // Equalizzatore a tempo di musica e avanzamento del brano.
    const eqBars = Array.from(section.querySelectorAll("[data-tree-eq] i"));
    const progressBar = section.querySelector("[data-tree-progress]");
    const EQ_REST = [0.42, 0.78, 0.56, 0.3];

    function beatAt(t) {
        if (t < BARS[0]) return -1;
        let k = 0;
        while (k < BARS.length - 2 && BARS[k + 1] <= t) k++;
        return 4 * (k + (t - BARS[k]) / (BARS[k + 1] - BARS[k]));
    }

    function updateMeters(t) {
        const inVideo = V && t >= V.vStart;
        const done = inVideo ? (t - V.vStart) / V.dur : t / EV.musicEnd;
        if (progressBar) progressBar.style.transform = "scaleX(" + clamp(done).toFixed(4) + ")";
        if (!eqBars.length) return;
        const live = !state.rm && (state.vOn ? state.vEndedAt === null && !videoEl.paused && !videoEl.muted
            : state.mode === "audio" && !audio.paused && state.endedAt === null);
        // Nel video non c'è un tempo di musica: un battito tranquillo.
        const b = !live ? -1 : inVideo ? (t - V.vStart) * 1.6 + 400 : beatAt(t);
        const fr = (x) => x - Math.floor(x);
        const pulse = (x) => 0.25 + 0.75 * Math.exp(-5 * fr(x));
        eqBars.forEach(function (el, k) {
            let h = EQ_REST[k];
            if (b >= 0 && (inVideo || t < EV.finalChord + 1.5)) {
                h = [pulse(b), 0.2 + 0.7 * pulse(b * 2 + 0.5), pulse(b + 0.5), 0.3 + 0.7 * pulse(b / 2)][k];
            }
            el.style.transform = "scaleY(" + h.toFixed(3) + ")";
        });
    }

    function frame(now) {
        state.raf = 0;
        if (!state.running) return;
        let t = sceneTime(now);
        // Fine del brano: parte il video degli auguri.
        if (V && !state.vOn && (state.mode === "audio" || state.mode === "wall") && t >= V.vStart) { startVideo(); t = sceneTime(now); }
        render(t, now);
        updateUI(t);
        updateMeters(t);
        prepareCards(t);
        syncLock();
        // Fermi e senza animazioni in corso: niente ridisegni inutili.
        const over = (state.endedAt !== null || state.vEndedAt !== null || state.mode === "wall") && t > EV.end + 3;
        const idle = (state.mode === "still" || isPaused() || over) && !handover;
        if (!idle) state.raf = window.requestAnimationFrame(frame);
    }

    function kick() {
        if (state.running && !state.raf) state.raf = window.requestAnimationFrame(frame);
    }

    /* ---------- risorse ---------- */

    function loadImage(src) {
        return new Promise(function (resolve) {
            if (!src) { resolve(null); return; }
            const img = new Image();
            img.decoding = "async";
            img.onload = function () {
                // Decodifica fuori dal disegno, per non bloccare l'animazione al primo uso.
                if (img.decode) img.decode().then(function () { resolve(img); }, function () { resolve(img); });
                else resolve(img);
            };
            img.onerror = function () { resolve(null); };
            img.src = src;
        });
    }

    // Foto in grande: 1000 px bastano sui telefoni, 1600 sugli schermi ampi.
    function cardSrc(p) {
        const r = Math.min(window.devicePixelRatio || 1, 2);
        const need = (L ? cardScale(p) * p.pw : Math.min(window.innerWidth - 32, 940)) * r;
        return need > 1050 || !p.midSrc ? p.fullSrc : p.midSrc;
    }

    let thumbsLoading = null, cardsLoading = null;

    function loadThumbs() {
        if (thumbsLoading) return thumbsLoading;
        let chain = Promise.resolve();
        prints.forEach(function (p) {
            chain = chain.then(function () {
                return loadImage(p.thumbSrc).then(function (img) { p.thumb = img; buildSprite(p); kick(); });
            });
        });
        thumbsLoading = chain;
        return chain;
    }

    function loadCards(count) {
        let chain = Promise.resolve();
        prints.slice(0, count).forEach(function (p) {
            chain = chain.then(function () {
                if (p.cardImg) return null;
                return loadImage(cardSrc(p)).then(function (img) { if (img) p.cardImg = img; });
            });
        });
        return chain;
    }

    let preloaded = false;
    function preload() {
        if (preloaded) return;
        preloaded = true;
        if (audio && audio.preload !== "auto") audio.preload = "auto";
        // Prima le prime foto in grande e le miniature (per l'albero), poi tutto il resto in ordine.
        loadCards(2).then(loadThumbs);
    }

    function loadAll() {
        preload();
        if (!cardsLoading) {
            cardsLoading = loadCards(2).then(function () { return loadCards(N); }).then(function () {
                // Foto pronte: ora si scarica il video degli auguri, così alla fine parte senza attese.
                if (videoEl && videoEl.preload !== "auto") {
                    videoEl.preload = "auto";
                    if (videoEl.readyState === 0 && videoEl.networkState !== 2) videoEl.load();
                }
            });
        }
        return cardsLoading;
    }

    /* ---------- dimensioni ---------- */

    function resize() {
        const rect = stage.getBoundingClientRect();
        if (!rect.width || !rect.height) return false;
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(rect.width * dpr);
        canvas.height = Math.round(rect.height * dpr);
        L = computeLayout(rect.width, rect.height);
        sparklePattern = null;
        buildTreeLayer();
        prints.forEach(buildSprite);
        positionLinks();
        state.uiKey = "";
        return true;
    }

    function positionLinks() {
        prints.forEach(function (p) {
            if (!p.link) return;
            const m = L.m, pad = Math.max(0, (40 - p.th * m) / 2);
            const st = p.link.style;
            st.left = (p.pinX - p.tw * m / 2 - pad) + "px";
            st.top = (p.pinY + HANG * m - pad) + "px";
            st.width = (p.tw * m + 2 * pad) + "px";
            st.height = (p.th * m + 2 * pad) + "px";
        });
    }

    let resizeTimer = 0;
    if (window.ResizeObserver) {
        new ResizeObserver(function () {
            window.clearTimeout(resizeTimer);
            resizeTimer = window.setTimeout(function () {
                if (state.running && resize()) { state.uiKey = ""; kick(); }
            }, 60);
        }).observe(stage);
    }

    /* ---------- comandi ---------- */

    function prefersReducedMotion() {
        return Boolean(reducedQuery && reducedQuery.matches);
    }

    function startLoop() {
        state.running = true;
        if (!L) resize();
        kick();
    }

    function startWall(t) {
        state.mode = "wall"; state.wallStart = performance.now() - (t || 0) * 1000; state.wallPausedAt = null;
        kick(); setToggle();
    }

    function playFromStart() {
        state.endedAt = null; state.lastT = 0; state.lastA = -1;
        resetVideo();
        if (videoEl) {
            // Dentro il tocco: così anche Safari lascerà partire il video con l'audio, alla fine.
            try { videoEl.load(); } catch (error) { /* niente */ }
        }
        state.closedPacket = false;
        state.rm = prefersReducedMotion();
        state.debug = false;
        state.uiKey = "";
        loadAll();
        if (audio) {
            try { audio.currentTime = 0; } catch (error) { /* non ancora caricato */ }
            const p = audio.play();
            state.mode = "audio";
            if (p && p.catch) {
                // Audio bloccato o non disponibile: l'animazione va avanti da sola e il pulsante offre l'audio.
                p.catch(function () { if (state.mode === "audio" && audio.paused) startWall(audio.currentTime || 0); });
            }
        } else {
            startWall(0);
        }
        stage.classList.add("is-playing");
        startLoop();
    }

    /* ---------- video degli auguri ---------- */

    function resetVideo() {
        state.vOn = false; state.vEndedAt = null; state.lastVA = -1; state.lastVT = 0;
        if (videoEl && !videoEl.paused) videoEl.pause();
        placeVideo(null);
    }

    // Prova con l'audio; se il browser non vuole, parte muto e il pulsante offre "Attiva l'audio";
    // se non parte neanche muto, il pulsante diventa "Riprendi".
    function playVideo() {
        const p = videoEl.play();
        if (!p || !p.catch) return;
        p.catch(function (error) {
            if (!state.vOn || !error || error.name !== "NotAllowedError" || videoEl.muted) { setToggle(); return; }
            videoEl.muted = true;
            const q = videoEl.play();
            if (q && q.catch) q.catch(function () { setToggle(); });
        });
    }

    function startVideo() {
        state.vOn = true; state.vEndedAt = null; state.lastVA = -1; state.lastVT = V.vStart; state.lastVP = performance.now();
        state.uiKey = "";
        try { if (videoEl.currentTime > 0) videoEl.currentTime = 0; } catch (error) { /* niente */ }
        videoEl.muted = false;
        playVideo();
        setToggle();
    }

    if (videoEl) {
        videoEl.removeAttribute("controls");
        // Nel palco, sotto il disegno: si vede solo dalla finestra aperta nella foto in grande.
        stage.insertBefore(videoEl, canvas);
        videoEl.disableRemotePlayback = true;
        videoEl.setAttribute("aria-hidden", "true");
        videoEl.addEventListener("loadedmetadata", function () {
            // La durata vera del file comanda i tempi della fine.
            if (V && isFinite(videoEl.duration) && videoEl.duration > 0 && Math.abs(videoEl.duration - V.dur) > 0.05) {
                setVideoTimes(V, videoEl.duration);
                state.uiKey = "";
            }
        });
        videoEl.addEventListener("ended", function () {
            if (state.vOn && state.vEndedAt === null) { state.vEndedAt = performance.now(); kick(); setToggle(); }
        });
        ["play", "pause", "playing", "volumechange", "canplay"].forEach(function (name) {
            videoEl.addEventListener(name, function () { state.uiKey = ""; kick(); setToggle(); });
        });
        videoEl.addEventListener("waiting", function () { if (state.vOn) stage.classList.add("is-waiting"); });
        videoEl.addEventListener("playing", function () { stage.classList.remove("is-waiting"); });
    }

    // Senza audio (riproduzione rifiutata): riparte la musica dal punto in cui è l'animazione.
    function unmute() {
        const t = sceneTime(performance.now());
        try { audio.currentTime = t; } catch (error) { /* niente */ }
        const p = audio.play();
        // Da qui il tempo è di nuovo quello dell'audio (se il salto non riesce, l'animazione lo segue).
        const ok = function () { state.mode = "audio"; state.lastT = 0; state.lastA = -1; state.uiKey = ""; kick(); setToggle(); };
        if (p && p.then) p.then(ok, function () { /* resta senza audio */ });
        else ok();
    }

    if (audio) {
        audio.addEventListener("ended", function () {
            if (state.mode === "audio") { state.endedAt = performance.now(); state.closedPacket = false; kick(); setToggle(); }
        });
        ["play", "pause", "playing"].forEach(function (name) {
            audio.addEventListener(name, function () { state.uiKey = ""; kick(); setToggle(); });
        });
        audio.addEventListener("waiting", function () { stage.classList.add("is-waiting"); });
        audio.addEventListener("playing", function () { stage.classList.remove("is-waiting"); });
        audio.removeAttribute("controls");
    }

    if (toggle) {
        toggle.addEventListener("click", function () {
            const s = toggle.getAttribute("data-state");
            if (s === "replay") { playFromStart(); return; }
            if (state.vOn) {
                if (s === "unmute") { videoEl.muted = false; if (videoEl.paused) playVideo(); }
                else if (s === "play") playVideo();
                else videoEl.pause();
                return;
            }
            if (s === "unmute") { unmute(); return; }
            if (state.mode === "audio" || state.mode === "still") {
                if (audio.paused) audio.play(); else audio.pause();
            }
        });
    }

    /* ---------- ingrandimento delle foto ---------- */

    const box = document.querySelector("[data-lightbox]");
    const boxImg = box ? box.querySelector("[data-lightbox-img]") : null;
    const boxVideo = box ? box.querySelector("[data-lightbox-video]") : null;
    const boxCount = box ? box.querySelector("[data-lightbox-count]") : null;
    let current = 0, lastLink = null;

    // Foto e video (in fondo) nello stesso visore; il video parte al tocco, con i suoi comandi.
    // Foto nel visore: subito una versione già caricata per l'albero (mai la foto di prima),
    // poi quella grande appena pronta. Lo spazio è sempre quello della foto grande, così non salta.
    let boxToken = 0;
    function setBoxImage(p, alt) {
        const token = ++boxToken;
        const w = p.d.w, h = p.d.h;
        boxImg.style.aspectRatio = w + " / " + h;
        boxImg.style.width = "min(" + w + "px, calc(100vw - 36px), calc((100vh - 150px) * " + (w / h).toFixed(4) + "))";
        boxImg.style.width = "min(" + w + "px, calc(100vw - 36px), calc((100svh - 150px) * " + (w / h).toFixed(4) + "))";
        boxImg.alt = alt;
        const full = new URL(p.fullSrc, document.baseURI).href;
        const quick = [p.cardImg, p.thumb].find(function (img) { return img && img.naturalWidth; });
        if (quick) boxImg.src = quick.src;
        else boxImg.removeAttribute("src");
        if (quick && quick.src === full) return;
        loadImage(p.fullSrc).then(function (img) {
            if (img && token === boxToken) boxImg.src = img.src;
        });
    }

    function showPhoto(i) {
        current = (i + N) % N;
        const p = prints[current];
        const label = p.link ? p.link.getAttribute("aria-label") : "";
        if (boxVideo) {
            if (!p.video) boxVideo.pause();
            boxVideo.hidden = !p.video;
        }
        boxImg.hidden = Boolean(p.video && boxVideo);
        if (p.video && boxVideo) {
            if (boxVideo.getAttribute("src") !== p.videoSrc) {
                boxVideo.setAttribute("src", p.videoSrc);
                boxVideo.setAttribute("poster", p.fullSrc);
            }
            boxVideo.setAttribute("aria-label", label);
            const q = boxVideo.play();
            if (q && q.catch) q.catch(function () { /* parte con il suo pulsante */ });
            if (boxCount) boxCount.textContent = (videoEl && videoEl.getAttribute("title")) || label;
        } else {
            setBoxImage(p, label);
            if (boxCount) boxCount.textContent = (current + 1) + " / " + NP;
        }
        // Precarica le vicine.
        [current + 1, current - 1].forEach(function (k) { const q = prints[(k + N) % N]; if (q && !q.video) loadImage(q.fullSrc); });
    }

    if (box && boxImg && typeof box.showModal === "function") {
        links.forEach(function (link, i) {
            link.addEventListener("click", function (event) {
                event.preventDefault();
                lastLink = link;
                showPhoto(i);
                box.showModal();
            });
        });
        if (tagEl) {
            tagEl.addEventListener("click", function () {
                lastLink = tagEl;
                showPhoto(0);
                box.showModal();
            });
        }
        box.querySelector("[data-lightbox-close]").addEventListener("click", function () { box.close(); });
        box.querySelector("[data-lightbox-prev]").addEventListener("click", function () { showPhoto(current - 1); });
        box.querySelector("[data-lightbox-next]").addEventListener("click", function () { showPhoto(current + 1); });
        box.addEventListener("click", function (event) { if (event.target === box) box.close(); });
        box.addEventListener("keydown", function (event) {
            if (event.key === "ArrowLeft") { event.preventDefault(); showPhoto(current - 1); }
            if (event.key === "ArrowRight") { event.preventDefault(); showPhoto(current + 1); }
        });
        box.addEventListener("close", function () {
            if (boxVideo) boxVideo.pause();
            if (lastLink) lastLink.focus({ preventScroll: true });
        });
        // Scorrimento col dito.
        let sx = null, sy = null;
        box.addEventListener("pointerdown", function (event) {
            if (event.target === boxVideo) { sx = null; return; }
            sx = event.clientX; sy = event.clientY;
        });
        box.addEventListener("pointerup", function (event) {
            if (sx === null) return;
            const dx = event.clientX - sx, dy = event.clientY - sy;
            sx = null;
            if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3) showPhoto(current + (dx < 0 ? 1 : -1));
        });
    }

    /* ---------- interfaccia per natale2026.js ---------- */

    window.GBCAlbero = {
        preload: preload,
        // Da chiamare dentro il clic, perché i browser permettano l'audio.
        play: function () { playFromStart(); },
        // Il pacchetto della pagina passa al palco: parte dal rettangolo indicato (coordinate della finestra).
        handover: function (rect) {
            startLoop();
            syncLock();
            if (!rect || !L || state.rm) return;
            const c = canvas.getBoundingClientRect();
            const gw = rect.width / 0.88;
            handover = { from: { cx: rect.left + rect.width / 2 - c.left, floorY: rect.bottom - c.top, gw }, start: performance.now(), dur: 750 };
            kick();
        },
        // Pacchetto già aperto in questa sessione: albero completo, musica ferma.
        showStill: function () {
            preload(); loadThumbs();
            state.mode = "still"; state.still = EV.end + 1; state.closedPacket = true; state.rm = prefersReducedMotion();
            startLoop();
            state.uiKey = ""; kick();
        },
        stop: function () {
            if (audio) { audio.pause(); try { audio.currentTime = 0; } catch (error) { /* niente */ } }
            resetVideo();
            state.mode = "off"; state.running = false; state.endedAt = null; handover = null;
            if (state.raf) { window.cancelAnimationFrame(state.raf); state.raf = 0; }
            stage.classList.remove("is-playing", "is-final", "is-done", "is-muted", "is-video", "is-waiting", "needs-tap");
            syncLock();
        },
        // Per le prove: scena ferma al tempo t (rm = movimento ridotto).
        debugAt: function (t, rm) {
            resetVideo();
            state.mode = "still"; state.still = t; state.closedPacket = t >= EV.bow + 0.4; state.debug = true; state.rm = Boolean(rm);
            if (!L) resize();
            state.running = true; state.uiKey = "";
            render(t, performance.now()); updateUI(t); updateMeters(t);
        },
        debugReady: function () {
            loadAll(); loadThumbs();
            return Promise.all([thumbsLoading, cardsLoading]);
        },
        // Per le prove: salta a t secondi del brano mentre suona (serve un server che accetti i salti).
        debugSeek: function (t) { if (audio) audio.currentTime = t; state.lastT = 0; state.lastA = -1; },
        debugState: function () {
            return { t: sceneTime(performance.now()), vOn: state.vOn, vEnded: state.vEndedAt !== null, mode: state.mode,
                vTime: videoEl ? videoEl.currentTime : null, vPaused: videoEl ? videoEl.paused : null, vMuted: videoEl ? videoEl.muted : null,
                lock: locked, toggle: toggle ? toggle.getAttribute("data-state") : null, end: EV.end };
        },
        info: function () {
            if (!L) return null;
            return {
                s: L.s, m: L.m, wide: L.wide, rows: L.rows.map((r) => r.ps.length), W: L.W, H: L.H,
                cards: prints.map((p) => Math.round(cardScale(p) * p.pw)),
                imgs: prints.map((p) => p.cardImg ? p.cardImg.naturalWidth : 0)
            };
        }
    };
})();
