// FACEPULSE 2.0
// SEE THE UNSEEN
// Science Festival 2027

(() => {

"use strict";

const mean = a =>
    a.reduce((x, y) => x + y, 0) / a.length;

const median = a =>
    [...a].sort((a, b) => a - b)[Math.floor(a.length / 2)];

// ANALIZA E FREKUENCËS

function peak(rows, k) {

    const values = rows.map(p => p.x[k]);

    const residual = values.map((v, i) => {

        const near = rows.filter(
            p => Math.abs(p.t - rows[i].t) < 0.55
        );

        return v - mean(near.map(p => p.x[k]));
    });

    const mid = median(residual);

    const limit = 5 * median(
        residual.map(x => Math.abs(x - mid))
    );

    if (!(limit > 0.00001)) return null;

    const signal = residual.map((x, i) =>

        Math.max(-limit, Math.min(limit, x - mid)) *
        (0.5 - 0.5 * Math.cos(
            2 * Math.PI * i / (rows.length - 1)
        ))
    );

    const energy = signal.reduce(
        (s, x) => s + x * x, 0
    );

    const powers = [];

    for (let bpm = 45; bpm <= 180; bpm++) {

        let a = 0;
        let b = 0;

        for (let i = 0; i < rows.length; i++) {

            const angle =
                2 * Math.PI * rows[i].t * bpm / 60;

            a += signal[i] * Math.cos(angle);
            b += signal[i] * Math.sin(angle);
        }

        powers.push(
            2 * (a * a + b * b) /
            (rows.length * energy)
        );
    }

    const top = Math.max(...powers);
    const index = powers.indexOf(top);

    const rival = Math.max(
        ...powers.filter(
            (_, i) => Math.abs(i - index) > 8
        )
    );

    return (
        top > 0.06 &&
        top > median(powers) * 7 &&
        top > rival * 1.25
    ) ? index + 45 : null;
}

// LLOGARITJA E PULSIT

function analyze(rows) {

    const windows = [

        rows.filter(
            p => p.t >= 3 && p.t < 16.5
        ),

        rows.filter(
            p => p.t >= 16.5
        )
    ];

    const rates = [];

    for (const part of windows) {

        if (
            part.length < 108 ||
            part.at(-1).t - part[0].t < 12 ||
            part.some(
                (p, i) => i > 0 &&
                p.t - part[i - 1].t > 0.65
            )
        ) {

            return "A • Kamera nuk dha mjaftueshëm pamje.";
        }

        if (
            part.filter(p => p.light < 20).length >
            part.length * 0.25
        ) {

            return "B • Ndriçimi është shumë i dobët.";
        }

        if (
            part.filter(p => p.light > 243).length >
            part.length * 0.25
        ) {

            return "C • Ndriçimi është shumë i fortë.";
        }

        const peaks = [0, 1, 2]
            .map(k => peak(part, k))
            .filter(Boolean);

        if (peaks.length < 2) {

            return "D • Ritmi nuk dallohet qartë në dy zona.";
        }

        const pair = peaks.filter(x =>

            peaks.some(
                y => x !== y && Math.abs(x - y) <= 5
            ) ||

            peaks.filter(y => y === x).length > 1
        );

        if (pair.length < 2) {

            return "E • Zonat japin ritme të ndryshme.";
        }

        rates.push(mean(pair));
    }

    if (Math.abs(rates[0] - rates[1]) > 7) {

        return "F • Sinjali ndryshoi gjatë matjes.";
    }

    return Math.round(mean(rates));
}

// NDËRTIMI I APLIKACIONIT

function init() {

    const el = id => document.getElementById(id);

    const video = el("video");
    const btn = el("startBtn");
    const graph = el("graph");

    const result =
        el("result").querySelector("h2");

    const msg =
        el("result").querySelector("p");

    // UDHËZIMET

    const info = document.createElement("p");

    info.textContent =
        "FacePulse 2.0 • Vendos kornizën e sipërme mbi ballë dhe dy të tjerat mbi faqe.";

    info.style.cssText = `
        font-size: 15px;
        line-height: 1.5;
        color: #84F7E7;
        margin: 15px auto;
    `;

    btn.before(info);

    const warning = document.createElement("p");

    warning.textContent =
        "Prototip shkollor • Jo për përdorim mjekësor";

    warning.style.cssText = `
        font-size: 12px;
        color: #91A4C2;
        margin: 15px;
    `;

    graph.after(warning);

    // KAMERA

    const box = document.createElement("div");

    const status = document.createElement("div");

    box.style.cssText = `
        position: relative;
        max-width: 440px;
        margin: 15px auto;
        display: none;
    `;

    video.before(box);
    box.append(video);
    box.after(status);

    status.style.cssText = `
        font-size: 17px;
        padding: 10px;
        color: #00E5C3;
        font-weight: bold;
    `;

    video.style.cssText = `
        display: block;
        width: 100%;
        height: auto;
        margin: 0;
        border: 0;
        border-radius: 20px;
        transform: scaleX(-1);
    `;

    video.playsInline = true;
    video.muted = true;

    // TRI KORNIZAT E FYTYRËS

    const markers = [0, 1, 2].map(() => {

        const m = document.createElement("div");

        m.style.cssText = `
            position: absolute;
            outline: 2px solid #00E5C3;
            border-radius: 7px;
            box-shadow: 0 0 12px #00E5C350;
            pointer-events: none;
        `;

        box.append(m);

        return m;
    });

    const small = document.createElement("canvas");

    small.width = 96;
    small.height = 20;

    const ctx = small.getContext("2d", {
        willReadFrequently: true
    });

    graph.width = 600;
    graph.height = 150;

    const pen = graph.getContext("2d");

    // GRAFIKU NË KOHË REALE

    function plot(rows) {

        const y = rows.slice(-120)
            .map(p => mean(p.x));

        const avg = mean(y);

        const scale = Math.max(
            0.001,
            ...y.map(v => Math.abs(v - avg))
        );

        pen.clearRect(0, 0, 600, 150);

        pen.strokeStyle = "#00E5C3";
        pen.lineWidth = 2;

        pen.shadowColor = "#00E5C3";
        pen.shadowBlur = 5;

        pen.beginPath();

        y.forEach((v, i) => {

            pen.lineTo(
                i * 5,
                75 - 65 * (v - avg) / scale
            );
        });

        pen.stroke();
    }

    let id = 0;
    let active = false;
    let stream;
    let raf;
    let timer;

    // PËRFUNDIMI I SKANIMIT

    function end(answer) {

        id++;
        active = false;

        cancelAnimationFrame(raf);
        clearTimeout(timer);

        if (stream) {

            stream.getTracks().forEach(
                track => track.stop()
            );
        }

        stream = null;
        video.srcObject = null;

        box.style.display = "none";

        btn.textContent = "Fillo skanimin";

        const ok = typeof answer === "number";

        result.textContent = ok
            ? "≈ " + answer + " BPM"
            : "-- BPM";

        msg.textContent = ok
            ? "Vlerësim eksperimental i pulsit"
            : answer;

        status.textContent = ok
            ? "Skanimi përfundoi ✓"
            : "FacePulse 2.0";
    }

    // FILLIMI I SKANIMIT

    async function start() {

        const token = ++id;

        active = true;

        btn.textContent = "Ndalo skanimin";

        result.textContent = "-- BPM";

        status.textContent =
            "Po përgatitet kamera...";

        msg.textContent =
            "Në pritje të sinjalit";

        pen.clearRect(0, 0, 600, 150);

        try {

            const cam = await navigator
                .mediaDevices.getUserMedia({

                    video: {
                        facingMode: "user"
                    },

                    audio: false
                });

            if (token !== id) {

                cam.getTracks().forEach(
                    track => track.stop()
                );

                return;
            }

            stream = cam;

            video.srcObject = cam;

            box.style.display = "block";

            timer = setTimeout(() => {

                end("A • Kamera u ndërpre.");

            }, 40000);

            await video.play();

            if (token !== id) return;

            const rows = [];

            const zero = performance.now();

            let previous = -1;
            let frameTime = -1;
            let geometry = "";
            let regions;

            function read(now) {

                if (token !== id) return;

                const t = (now - zero) / 1000;

                if (t >= 30) {

                    end(analyze(rows));

                    return;
                }

                raf = requestAnimationFrame(read);

                if (
                    video.readyState < 2 ||
                    t - previous < 0.029 ||
                    frameTime === video.currentTime
                ) return;

                previous = t;
                frameTime = video.currentTime;

                const w = video.videoWidth;
                const h = video.videoHeight;

                const s = Math.min(w, h);

                if (!s) return;

                // POZICIONIMI I ZONAVE

                if (geometry !== w + "x" + h) {

                    if (geometry) {

                        end("A • Ekrani u rrotullua. Fillo përsëri.");

                        return;
                    }

                    geometry = w + "x" + h;

                    regions = [

                        [0, -0.17, 0.21, 0.08],

                        [-0.135, 0.065, 0.09, 0.075],

                        [0.135, 0.065, 0.09, 0.075]

                    ].map(([x, y, a, b], i) => {

                        const left =
                            w / 2 + (x - a / 2) * s;

                        const top =
                            h / 2 + (y - b / 2) * s;

                        Object.assign(

                            markers[i].style,

                            {
                                left: 100 * left / w + "%",
                                top: 100 * top / h + "%",
                                width: 100 * a * s / w + "%",
                                height: 100 * b * s / h + "%"
                            }
                        );

                        return [
                            w - left - a * s,
                            top,
                            a * s,
                            b * s
                        ];
                    });
                }

                // ANALIZA E NGJYRAVE RGB

                regions.forEach((r, i) => {

                    ctx.drawImage(
                        video,
                        ...r,
                        i * 32,
                        0,
                        32,
                        20
                    );
                });

                const pixels = ctx.getImageData(
                    0, 0, 96, 20
                ).data;

                const rgb = [

                    [0, 0, 0],
                    [0, 0, 0],
                    [0, 0, 0]

                ];

                for (
                    let i = 0;
                    i < pixels.length;
                    i += 4
                ) {

                    const zone = rgb[
                        Math.floor(
                            ((i / 4) % 96) / 32
                        )
                    ];

                    for (let j = 0; j < 3; j++) {

                        zone[j] += pixels[i + j] / 640;
                    }
                }

                const light = median(
                    rgb.map(a => a[1])
                );

                const x = rgb.map(([r, g, b]) =>

                    Math.log(
                        (g + 1) /
                        (0.65 * r + 0.35 * b + 1)
                    )
                );

                rows.push({
                    t,
                    x,
                    light
                });

                // INFORMACIONI GJATË SKANIMIT

                if (rows.length % 3 === 1) {

                    plot(rows);

                    status.textContent = (

                        t < 3
                            ? "Pozicionohu"

                            : light < 20
                            ? "Shumë errët"

                            : light > 243
                            ? "Shumë ndriçim"

                            : "Qëndro pa lëvizur"

                    ) + " • " + Math.ceil(30 - t) + " s";

                    msg.textContent =

                        "FPS: " +

                        Math.round(
                            rows.length / Math.max(1, t)
                        ) +

                        " • Duke analizuar sinjalin";
                }
            }

            raf = requestAnimationFrame(read);

        } catch (error) {

            if (token === id) {

                end("G • Kontrollo lejen e kamerës.");
            }

            console.error(error);
        }
    }

    // BUTONI KRYESOR

    btn.onclick = () => {

        if (active) {

            end("Skanimi u ndal.");

        } else {

            start();
        }
    };

    const close = () => {

        if (active) {

            end("Prova u ndërpre.");
        }
    };

    window.addEventListener("pagehide", close);

    document.addEventListener(
        "visibilitychange",
        () => {

            if (document.hidden) close();
        }
    );
}

if (document.readyState === "loading") {

    document.addEventListener(
        "DOMContentLoaded",
        init
    );

} else {

    init();
}

})();