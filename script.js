// FACEPULSE 3.0
// SEE THE UNSEEN
// Science Festival 2027

(() => {

"use strict";

const avg = a =>
    a.reduce((s,x) => s+x,0) / a.length;

const med = a =>
    [...a].sort((a,b) => a-b)[Math.floor(a.length/2)];

const rms = a =>
    Math.sqrt(avg(a.map(x => x*x)));

// ALGORITMI POS

function pos(rows,k){

    const rgb = rows.map(p => p.rgb[k]);
    const y = rows.map(() => 0);
    const count = y.slice();

    for(let i=0;i<rows.length;i++){

        let j=i;

        while(
            j<rows.length &&
            rows[j].t-rows[i].t<1.6
        ) j++;

        if(
            j-i<12 ||
            rows[j-1].t-rows[i].t<1.45
        ) continue;

        const block = rgb.slice(i,j);

        const m = [0,1,2].map(c =>
            avg(block.map(p => p[c]))
        );

        if(Math.min(...m)<5) continue;

        const a=[];
        const b=[];

        for(const p of block){

            const [r,g,z] = p.map(
                (v,c) => v/m[c]
            );

            a.push(g-z);
            b.push(g+z-2*r);
        }

        const alpha = Math.min(
            5,
            rms(a)/(rms(b)+1e-9)
        );

        for(let n=i;n<j;n++){

            y[n] += a[n-i]+alpha*b[n-i];

            count[n]++;
        }
    }

    return y.map(
        (x,i) => x/Math.max(1,count[i])
    );
}

// ANALIZA E FREKUENCËS

function peak(rows,signal){

    const mid = med(signal);

    const limit = 6*med(
        signal.map(x => Math.abs(x-mid))
    );

    if(!(limit>0.00004)) return null;

    const s = signal.map((v,i) =>

        Math.max(
            -limit,
            Math.min(limit,v-mid)
        ) *

        Math.sin(
            Math.PI*i/(signal.length-1)
        )**2
    );

    const energy = avg(
        s.map(x => x*x)
    );

    const spectrum=[];

    for(let bpm=40;bpm<=190;bpm++){

        let a=0;
        let b=0;

        rows.forEach((p,i) => {

            const phi = Math.PI*bpm*p.t/30;

            a += s[i]*Math.cos(phi);

            b += s[i]*Math.sin(phi);
        });

        spectrum.push(
            2*(a*a+b*b) /
            (energy*s.length*s.length)
        );
    }

    const max = Math.max(...spectrum);

    const i = spectrum.indexOf(max);

    const next = Math.max(

        ...spectrum.filter(
            (_,j) => Math.abs(i-j)>10
        )
    );

    if(
        max<0.10 ||
        max<med(spectrum)*8 ||
        max<next*1.35 ||
        i<5 ||
        i>140
    ) return null;

    return i+40;
}

// ANALIZA E TRI ZONAVE

function segment(rows){

    if(
        rows.length<105 ||
        rows.at(-1).t-rows[0].t<9.5 ||
        rows.some(
            (p,i) => i &&
            p.t-rows[i-1].t>0.3
        )
    ) return "A";

    const peaks = [0,1,2]

        .map(k => peak(rows,pos(rows,k)))

        .filter(Boolean);

    if(peaks.length<2) return "D";

    const group = peaks.filter(
        x => Math.abs(x-med(peaks))<=5
    );

    if(group.length<2) return "E";

    return Math.round(avg(group));
}

// REZULTATI PËRFUNDIMTAR

function combine(parts){

    const a = parts.filter(Number.isFinite);

    if(a.length<2){

        return parts.find(
            x => typeof x==="string"
        );
    }

    if(
        Math.max(...a)-Math.min(...a)>7
    ) return "F";

    return Math.round(avg(a));
}

if(typeof document==="undefined"){

    module.exports={segment,combine};

    return;
}

// ELEMENTET E APLIKACIONIT

const $ = id => document.getElementById(id);

const btn = $("startBtn");

const video = $("video");

const graph = $("graph");

const result = $("result");

const title = result.querySelector("h2");

const note = result.querySelector("p");

// DIZAJNI I FACEPULSE 3.0

const style = document.createElement("style");

style.textContent=`

body {
    padding: 18px 12px;
}

header {
    margin-bottom: 18px;
}

header h1 {
    font-size: 41px;
}

main {
    max-width: 510px;
    padding: 20px 16px;
}

main h2 {
    font-size: 21px;
    margin: 6px auto;
}

main p {
    font-size: 14px;
}

button {
    margin: 12px auto;
    padding: 13px 25px;
}

#stage {
    position: relative;
    margin: 0 auto;
    width: min(100%,340px);
    overflow: hidden;
    border-radius: 16px;
}

#stage video {
    display: block;
    width: 100%;
    margin: 0;
    border: 0;
    border-radius: 0;
}

#stage i {
    position: absolute;
    border: 2px solid #21f4cb;
    border-radius: 8px;
    box-shadow: 0 0 0 1px #06183280;
}

#fpStatus {
    font-size: 16px;
    color: #75ffe1;
    font-weight: bold;
    margin: 8px 0;
}

#result {
    margin: 8px auto;
    padding: 12px;
}

#result h2 {
    font-size: 28px;
}

#graph {
    height: 74px;
    margin-top: 8px;
}

progress {
    width: 100%;
    height: 9px;
    accent-color: #00e5c3;
}

#tag {
    color: #71ffe0;
    font: bold 12px Arial;
    letter-spacing: 2px;
}

#legal {
    font-size: 12px;
    margin: 12px auto 0;
    color: #c2d5ee;
}

[hidden] {
    display: none !important;
}

`;

document.head.append(style);

// UDHËZIMET

const intro = document.querySelector("main > p");

intro.textContent =
    "Mbështete telefonin përballë fytyrës. Matja nis vetë kur shfaqen tri kornizat.";

document.querySelector("main").insertAdjacentHTML(

    "afterbegin",

    '<div id="tag">FacePulse 3.0</div>'
);

btn.insertAdjacentHTML(

    "beforebegin",

    `
    <div id="stage" hidden></div>

    <p id="fpStatus" role="status"></p>

    <progress
        id="bar"
        max="30"
        value="0"
        hidden>
    </progress>
    `
);

const stage = $("stage");

const status = $("fpStatus");

const bar = $("bar");

stage.append(video);

video.muted = true;

video.playsInline = true;

const marks = [0,1,2].map(() =>

    stage.appendChild(
        document.createElement("i")
    )
);

graph.insertAdjacentHTML(

    "afterend",

    `
    <p id="legal">
        Prototip shkollor • Jo për përdorim mjekësor.
        <br>
        Videoja nuk ruhet.
        Interneti duhet për modelin e fytyrës.
    </p>
    `
);

result.hidden = true;

graph.hidden = true;

graph.width = 600;

graph.height = 110;

const pen = graph.getContext("2d");

const small = document.createElement("canvas");

small.width = 120;

small.height = 24;

const ctx = small.getContext("2d", {

    willReadFrequently: true

});

let detector;

let stream;

let session = 0;

let active = false;

let frame;

let timeout;

// NGARKIMI I MEDIAPIPE

async function load(){

    const url =
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14";

    const {
        FaceDetector,
        FilesetResolver
    } = await import(url+"/vision_bundle.mjs");

    const files =
        await FilesetResolver.forVisionTasks(
            url+"/wasm"
        );

    return FaceDetector.createFromOptions(

        files,

        {

            baseOptions: {

                modelAssetPath:
                "https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite"

            },

            runningMode: "VIDEO",

            minDetectionConfidence: 0.68
        }
    );
}

// ZBULIMI AUTOMATIK I FYTYRËS

function locate(w,h,now){

    const faces =
        detector.detectForVideo(
            video,
            now
        ).detections;

    if(faces.length!==1){

        return faces.length
            ? "Vetëm një fytyrë në ekran"
            : "Shiko drejt kamerës";
    }

    const eyes = faces[0].keypoints

        .slice(0,2)

        .sort((a,b) => a.x-b.x);

    const x =
        (eyes[0].x+eyes[1].x)*w/2;

    const y =
        (eyes[0].y+eyes[1].y)*h/2;

    const d =
        (eyes[1].x-eyes[0].x)*w;

    if(d<Math.min(w,h)*0.15){

        return "Afrohu pak";
    }

    if(
        Math.abs(
            eyes[0].y-eyes[1].y
        )*h>d*0.15
    ){

        return "Mbaje kokën drejt";
    }

    const rects = [

        [0,-0.51,0.85,0.29],

        [-0.57,0.46,0.39,0.33],

        [0.57,0.46,0.39,0.33]

    ].map(([a,b,c,e]) => [

        x+(a-c/2)*d,

        y+(b-e/2)*d,

        c*d,

        e*d
    ]);

    if(
        rects.some(([a,b,c,e]) =>

            a<0 ||
            b<0 ||
            a+c>w ||
            b+e>h
        )
    ){

        return "Vendose fytyrën në qendër";
    }

    return {x,y,d,rects};
}

// ANALIZA E NGJYRAVE TË LËKURËS

function sample(rects){

    rects.forEach((r,i) =>

        ctx.drawImage(

            video,

            ...r,

            40*i,

            0,

            40,

            24
        )
    );

    const data =
        ctx.getImageData(
            0,0,120,24
        ).data;

    const zones = [

        [0,0,0],

        [0,0,0],

        [0,0,0]
    ];

    for(let i=0;i<data.length;i+=4){

        const c = zones[

            Math.floor((i/4%120)/40)

        ];

        for(let j=0;j<3;j++){

            c[j] += data[i+j]/960;
        }
    }

    return zones;
}

// MESAZHET E GABIMEVE

const errors = {

    A: "Pamje të pamjaftueshme. Mbyll aplikacionet e tjera dhe provo përsëri.",

    D: "Sinjal i dobët në disa zona. Kontrollo që kornizat të jenë mbi lëkurë.",

    E: "Zonat e fytyrës dhanë ritme të ndryshme.",

    F: "Tri pjesët e provës nuk dhanë një ritëm të qëndrueshëm.",

    G: "Kontrollo lejen e kamerës në Safari.",

    M: "Modeli i fytyrës nuk u ngarkua. Kontrollo internetin dhe provo përsëri.",

    T: "Matja nuk përfundoi brenda kohës së provës."
};

// PËRFUNDIMI I MATJES

function finish(value,parts=[]){

    active=false;

    session++;

    cancelAnimationFrame(frame);

    clearTimeout(timeout);

    if(stream){

        stream.getTracks().forEach(
            t => t.stop()
        );
    }

    stream=null;

    video.srcObject=null;

    stage.hidden=true;

    bar.hidden=true;

    btn.textContent="Provo përsëri";

    intro.hidden=false;

    const ok=Number.isFinite(value);

    status.textContent = ok

        ? "Vlerësim eksperimental"

        : errors[value]

        ? "Pa rezultat · "+value

        : "Prova u ndal";

    result.hidden=!value;

    title.textContent = ok

        ? "≈ "+value+" BPM"

        : errors[value] || "";

    if(!ok){

        title.style.fontSize="17px";

    } else {

        title.style.fontSize="";
    }

    note.textContent = parts.length

        ? "Pjesët e provës • "+

            parts.map(v =>

                Number.isFinite(v)
                    ? "✓"
                    : v

            ).join("   ")

        : "";

    if(!value) graph.hidden=true;
}

// FILLIMI I SKANIMIT

async function start(){

    const id=++session;

    active=true;

    intro.hidden=true;

    btn.textContent="Ndalo";

    result.hidden=true;

    graph.hidden=true;

    status.textContent =
        "Po ngarkohet modeli i fytyrës…";

    timeout=setTimeout(

        () => finish("M"),

        40000
    );

    try{

        if(!detector){

            const model=await load();

            if(id!==session){

                model.close();

                return;
            }

            detector=model;
        }

    } catch(e){

        console.error(e);

        if(id===session) finish("M");

        return;
    }

    clearTimeout(timeout);

    status.textContent =
        "Po hapet kamera…";

    try{

        const cam =
            await navigator.mediaDevices.getUserMedia({

                video: {

                    facingMode: "user",

                    width: {
                        ideal: 640
                    },

                    frameRate: {
                        ideal: 30
                    }
                },

                audio: false
            });

        if(id!==session){

            cam.getTracks().forEach(
                t => t.stop()
            );

            return;
        }

        stream=cam;

        stage.hidden=false;

        video.srcObject=cam;

        marks.forEach(
            m => m.hidden=true
        );

        timeout=setTimeout(

            () => finish("T"),

            95000
        );

        await video.play();

    } catch(e){

        if(id===session) finish("G");

        return;
    }

    if(id!==session) return;

    bar.hidden=false;

    bar.value=0;

    let anchor=null;

    let lastCheck=-1000;

    let lastFrame=-1;

    let ready=0;

    let rows=[];

    let parts=[];

    let prev=-1;

    let light=0;

    // RIFILLIMI I PJESËS

    function reset(text){

        anchor=null;

        ready=0;

        rows=[];

        light=0;

        bar.value=parts.length*10;

        marks.forEach(
            m => m.hidden=true
        );

        graph.hidden=true;

        status.textContent=text;
    }

    // ANALIZA NË KOHË REALE

    function tick(){

        if(id!==session) return;

        frame=requestAnimationFrame(tick);

        const now=performance.now();

        const w=video.videoWidth;

        const h=video.videoHeight;

        if(
            !w ||
            !h ||
            video.readyState<2 ||
            video.currentTime===lastFrame ||
            now-prev<26
        ) return;

        prev=now;

        lastFrame=video.currentTime;

        try{

            if(
                !anchor ||
                now-lastCheck>220
            ){

                lastCheck=now;

                const face=locate(w,h,now);

                if(typeof face==="string"){

                    reset(face);

                    return;
                }

                // KONTROLLI I LËVIZJES

                if(

                    anchor && (

                        Math.hypot(
                            anchor.x-face.x,
                            anchor.y-face.y
                        )>anchor.d*0.12 ||

                        Math.abs(
                            anchor.d-face.d
                        )>anchor.d*0.15
                    )
                ){

                    reset(
                        "Lëvizje • po rifillon kjo pjesë"
                    );

                    return;
                }

                // POZICIONIMI I KORNIZAVE

                if(!anchor){

                    anchor=face;

                    ready=now+1200;

                    anchor.rects.forEach(

                        ([x,y,a,b],i) => {

                            marks[i].hidden=false;

                            Object.assign(

                                marks[i].style,

                                {

                                    left:
                                    100*(w-x-a)/w+"%",

                                    top:
                                    100*y/h+"%",

                                    width:
                                    100*a/w+"%",

                                    height:
                                    100*b/h+"%"
                                }
                            );
                        }
                    );
                }
            }

            // KONTROLLI I NDRIÇIMIT

            const rgb=sample(anchor.rects);

            const g=med(
                rgb.map(p => p[1])
            );

            if(g<22 || g>240){

                reset(

                    g<22

                    ? "Duhet pak më shumë dritë"

                    : "Shmang dritën e fortë"
                );

                return;
            }

            if(now<ready){

                status.textContent =
                    "Qëndro pa lëvizur…";

                light=g;

                return;
            }

            if(
                light &&
                Math.abs(g-light)>light*0.18
            ){

                reset(
                    "Drita ndryshoi • po rifillon kjo pjesë"
                );

                return;
            }

            light=light||g;

            const t=now/1000;

            rows.push({t,rgb});

            const elapsed=t-rows[0].t;

            bar.value =
                10*parts.length+elapsed;

            status.textContent =

                "Pjesa "+

                (parts.length+1)+

                "/3 · edhe "+

                Math.max(
                    0,
                    Math.ceil(10-elapsed)
                )+

                " s";

            // GRAFIKU

            if(rows.length%4===0){

                graph.hidden=false;

                const a=rows.slice(-120)

                    .map(p =>

                        avg(
                            p.rgb.map(

                                ([r,g,b]) =>

                                g/(r+b+1)
                            )
                        )
                    );

                const m=avg(a);

                const scale=Math.max(

                    0.001,

                    ...a.map(
                        v => Math.abs(v-m)
                    )
                );

                pen.clearRect(0,0,600,110);

                pen.beginPath();

                pen.strokeStyle="#00e5c3";

                pen.lineWidth=3;

                a.forEach((v,i) =>

                    pen.lineTo(

                        i*5,

                        55-(v-m)*49/scale
                    )
                );

                pen.stroke();

                pen.fillStyle="#bad6ee";

                pen.font="15px Arial";

                pen.fillText(
                    "Ndryshimi i ngjyrës",
                    10,
                    17
                );
            }

            // PËRFUNDIMI I ÇDO PJESËJE

            if(elapsed>=10){

                parts.push(segment(rows));

                if(parts.length===3){

                    finish(
                        combine(parts),
                        parts
                    );

                    return;
                }

                reset(
                    "Pjesa u regjistrua • qëndro në pozicion"
                );
            }

        } catch(e){

            console.error(e);

            finish("M");
        }
    }

    tick();
}

// BUTONI I SKANIMIT

btn.onclick = () =>

    active ? finish() : start();

// MBYLLJA E KAMERËS

const close = () => {

    if(active) finish();
};

window.addEventListener(
    "pagehide",
    close
);

document.addEventListener(

    "visibilitychange",

    () => {

        if(document.hidden) close();
    }
);

})();