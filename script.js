// FACEPULSE - SEE THE UNSEEN
// Science Festival 2027

const video = document.getElementById("video");
const startBtn = document.getElementById("startBtn");
const result = document.querySelector("#result h2");
const message = document.querySelector("#result p");

const graph = document.getElementById("graph");
const graphCtx = graph.getContext("2d");

graph.width = 600;
graph.height = 150;

const canvas = document.createElement("canvas");
const ctx = canvas.getContext("2d", {
    willReadFrequently: true
});

canvas.width = 80;
canvas.height = 40;

let stream = null;
let scanning = false;
let animationId;
let samples = [];
let baseline;
let scanId = 0;

// Korniza për pozicionimin e ballit

const container = document.createElement("div");

container.style.position = "relative";
container.style.maxWidth = "500px";
container.style.margin = "15px auto";
container.style.display = "none";

video.before(container);
container.appendChild(video);

video.style.width = "100%";
video.style.margin = "0";
video.style.height = "auto";
video.playsInline = true;
video.muted = true;

const frame = document.createElement("div");

frame.style.cssText = `
    position: absolute;
    top: 26%;
    left: 36%;
    width: 28%;
    height: 10%;
    border: 2px solid #00E5C3;
    border-radius: 8px;
    box-sizing: border-box;
    pointer-events: none;
`;

container.appendChild(frame);

// Udhëzimet

const instructions = document.createElement("p");

instructions.textContent =
    "Vendos ballin brenda kornizës së gjelbër dhe qëndro pa lëvizur.";

instructions.style.color = "#00E5C3";
instructions.style.fontSize = "15px";

startBtn.before(instructions);

// Hapja e kamerës

async function startCamera() {

    const id = ++scanId;

    try {

        scanning = true;
        samples = [];
        baseline = undefined;

        result.textContent = "-- BPM";
        message.textContent = "Po hapet kamera...";
        startBtn.textContent = "Ndalo skanimin";

        graphCtx.clearRect(0, 0, 600, 150);

        const camera = await navigator.mediaDevices.getUserMedia({
            video: {
                facingMode: "user",
                width: { ideal: 640 },
                height: { ideal: 480 }
            },
            audio: false
        });

        if (id !== scanId) {
            camera.getTracks().forEach(track => track.stop());
            return;
        }

        stream = camera;
        video.srcObject = stream;

        container.style.display = "block";
        video.style.display = "block";

        await video.play();

        if (id !== scanId) return;

        const startTime = performance.now();

        let previousTime = 0;
        let previousFrame = -1;

        function analyzeFrame(now) {

            if (!scanning || id !== scanId) return;

            const time = (now - startTime) / 1000;

            if (time >= 30) {

                const bpm = calculateBPM(samples);

                stopCamera();

                if (bpm !== null) {

                    result.textContent = "≈ " + bpm + " BPM";

                    message.textContent =
                        "Vlerësim eksperimental i pulsit";

                } else {

                    result.textContent = "-- BPM";

                    message.textContent =
                        "Sinjal i paqartë. Provo përsëri me ndriçim më të mirë.";

                }

                return;
            }

            animationId = requestAnimationFrame(analyzeFrame);

            if (
                video.readyState < 2 ||
                video.currentTime === previousFrame ||
                time - previousTime < 0.028
            ) return;

            previousFrame = video.currentTime;

            message.textContent =
                "Duke analizuar... " +
                Math.ceil(30 - time) +
                " sekonda";

            const width = video.videoWidth;
            const height = video.videoHeight;

            if (!width || !height) return;

            // Analizimi i zonës së ballit

            ctx.drawImage(
                video,
                width * 0.36,
                height * 0.26,
                width * 0.28,
                height * 0.10,
                0,
                0,
                80,
                40
            );

            const pixels = ctx.getImageData(
                0, 0, 80, 40
            ).data;

            let red = 0;
            let green = 0;

            for (let i = 0; i < pixels.length; i += 4) {

                red += pixels[i];
                green += pixels[i + 1];

            }

            red /= 3200;
            green /= 3200;

            if (
                red < 15 || green < 15 ||
                red > 250 || green > 250
            ) {

                message.textContent =
                    "Rregullo ndriçimin e fytyrës.";

                return;
            }

            // Përpunimi i sinjalit të ngjyrave

            const ratio = Math.log(green / red);

            if (baseline === undefined) {
                baseline = ratio;
            }

            baseline += (ratio - baseline) *
                (1 - Math.exp(-(time - previousTime) / 0.35));

            previousTime = time;

            const signal = ratio - baseline;

            samples.push({
                time: time,
                value: signal
            });

            drawGraph();

        }

        animationId = requestAnimationFrame(analyzeFrame);

    } catch (error) {

        if (id !== scanId) return;

        stopCamera();

        message.textContent =
            "Kamera nuk u hap. Kontrollo lejet.";

        console.error(error);

    }
}

// Llogaritja e pulsit

function calculateBPM(data) {

    function findFrequency(values) {

        if (values.length < 120) return null;

        const duration =
            values[values.length - 1].time -
            values[0].time;

        if (duration < 12) return null;

        const average =
            values.reduce((sum, p) => sum + p.value, 0)
            / values.length;

        const signal = values.map(
            p => p.value - average
        );

        const energy = signal.reduce(
            (sum, x) => sum + x * x, 0
        );

        if (energy / values.length < 1e-9) {
            return null;
        }

        let bestPower = 0;
        let bestBPM = null;

        for (let bpm = 45; bpm <= 180; bpm++) {

            let a = 0;
            let b = 0;

            for (let i = 0; i < values.length; i++) {

                const angle =
                    2 * Math.PI * values[i].time * bpm / 60;

                a += signal[i] * Math.cos(angle);
                b += signal[i] * Math.sin(angle);

            }

            const power =
                2 * (a * a + b * b) /
                (values.length * energy);

            if (power > bestPower) {

                bestPower = power;
                bestBPM = bpm;

            }
        }

        return bestPower >= 0.15 ? bestBPM : null;

    }

    const first = findFrequency(
        data.filter(p => p.time >= 3 && p.time < 16.5)
    );

    const second = findFrequency(
        data.filter(p => p.time >= 16.5)
    );

    if (
        first === null ||
        second === null ||
        Math.abs(first - second) > 6
    ) {
        return null;
    }

    return Math.round((first + second) / 2);

}

// Grafiku në kohë reale

function drawGraph() {

    graphCtx.clearRect(0, 0, 600, 150);

    const points = samples.slice(-150);

    const max = Math.max(
        0.001,
        ...points.map(p => Math.abs(p.value))
    );

    graphCtx.beginPath();
    graphCtx.strokeStyle = "#00E5C3";
    graphCtx.lineWidth = 3;
    graphCtx.shadowColor = "#00E5C3";
    graphCtx.shadowBlur = 6;

    points.forEach((point, index) => {

        const x = index * 4;
        const y = 75 - (point.value / max) * 60;

        if (index === 0) {
            graphCtx.moveTo(x, y);
        } else {
            graphCtx.lineTo(x, y);
        }

    });

    graphCtx.stroke();

}

// Mbyllja e kamerës

function stopCamera() {

    scanning = false;
    scanId++;

    cancelAnimationFrame(animationId);

    if (stream) {

        stream.getTracks().forEach(track => track.stop());
        stream = null;

    }

    video.srcObject = null;
    video.style.display = "none";
    container.style.display = "none";

    startBtn.textContent = "Fillo skanimin";

}

// Funksionimi i butonit

startBtn.addEventListener("click", () => {

    if (scanning) {

        stopCamera();

        result.textContent = "-- BPM";
        message.textContent = "Skanimi u ndërpre.";

    } else {

        startCamera();

    }

});

window.addEventListener("pagehide", stopCamera);

document.addEventListener("visibilitychange", () => {

    if (document.hidden && scanning) {

        stopCamera();
        message.textContent = "Skanimi u ndërpre.";

    }

});