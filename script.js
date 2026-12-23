const startBtn = document.getElementById("startBtn");
const video = document.getElementById("video");
const result = document.querySelector("#result h2");
const message = document.querySelector("#result p");

let stream = null;
let timer = null;

async function startCamera() {
    try {
        startBtn.disabled = true;

        stream = await navigator.mediaDevices.getUserMedia({
            video: {
                facingMode: "user"
            },
            audio: false
        });

        video.srcObject = stream;
        video.style.display = "block";

        await video.play();

        startBtn.disabled = false;
        startBtn.textContent = "Ndalo skanimin";

        let seconds = 30;

        result.textContent = seconds + " s";

        message.textContent =
            "Qëndroni pa lëvizur përpara kamerës";

        timer = setInterval(() => {
            seconds--;

            result.textContent = seconds + " s";

            if (seconds <= 0) {
                stopCamera();

                result.textContent = "✓";

                message.textContent =
                    "Prova e kamerës përfundoi";
            }
        }, 1000);

    } catch (error) {
        stopCamera();

        message.textContent =
            "Kamera nuk u hap. Kontrolloni lejet.";

        console.error(error);
    }
}

function stopCamera() {
    clearInterval(timer);

    if (stream) {
        stream.getTracks().forEach(track => track.stop());
        stream = null;
    }

    video.srcObject = null;
    video.style.display = "none";

    startBtn.disabled = false;
    startBtn.textContent = "Fillo skanimin";

    result.textContent = "-- BPM";
    message.textContent = "Rrahje për minutë";
}

startBtn.addEventListener("click", () => {
    if (stream) {
        stopCamera();
    } else {
        startCamera();
    }
});

window.addEventListener("pagehide", stopCamera);