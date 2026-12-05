import { DATA } from "./data/albums.js";

// DOM references and cover artwork helpers.
const $ = (s) => document.querySelector(s),
  scene = $("#scene"),
  wall = $("#wall"),
  shelf = $("#shelf"),
  row = $(".row"),
  reduced = matchMedia("(prefers-reduced-motion: reduce)");
const escapeXML = (s) =>
  s.replace(
    /[&<>"']/g,
    (c) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&apos;",
      })[c],
  );
function light(c) {
  const rgb = c.match(/\w\w/g).map((x) => parseInt(x, 16));
  return rgb[0] * 0.299 + rgb[1] * 0.587 + rgb[2] * 0.114 > 155;
}
function cover(a) {
  if (a.cover) return a.cover;
  const ink = light(a.color) ? "#17181c" : "#f6f3ec";
  let motif = "";
  for (let i = 0; i < 9; i++) {
    if (a.motif === 0)
      motif += `<circle cx="160" cy="158" r="${12 + i * 10}" fill="none" stroke="${ink}" stroke-width="2"/>`;
    if (a.motif === 1)
      motif += `<path d="M${i * 40 - 100} 230l170-170" stroke="${ink}" stroke-width="10"/>`;
    if (a.motif === 3)
      for (let j = 0; j < 6; j++)
        motif += `<circle cx="${35 + i * 30}" cy="${80 + j * 25}" r="${2 + ((i + j) % 6)}" fill="${ink}"/>`;
    if (a.motif === 4)
      motif += `<rect x="${36 + i * 29}" y="${150 - (20 + ((i * 19) % 65)) / 2}" width="16" height="${20 + ((i * 19) % 65)}" rx="8" fill="${ink}"/>`;
  }
  if (a.motif === 2)
    motif = `<circle cx="160" cy="140" r="60" fill="${ink}"/><path d="M0 180h320v35H0Z" fill="${ink}"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320"><rect width="320" height="320" fill="${a.color}"/><g opacity=".24">${motif}</g><g fill="${ink}" font-family="Arial,sans-serif"><text x="20" y="30" font-size="13" font-weight="bold">${escapeXML(a.artist.toUpperCase())}</text><text x="300" y="49" text-anchor="end" font-family="monospace" font-size="10">${a.year}</text><text x="20" y="287" font-size="22" font-weight="bold">${escapeXML(a.title)}</text></g></svg>`;
  return (a.cover =
    "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg));
}

// Build the shelf order and prepare the album artwork.
let records = [],
  pi = 0;
DATA.albums.forEach((a, i) => {
  records.push(a);
  for (let j = 0; j < (i % 3 === 2 ? 2 : 3); j++)
    records.push(DATA.plain[pi++]);
});
records.forEach((a, i) => {
  a.index = i;
  cover(a);
});
$(".room").src = DATA.room;
$("#avatar").src = import.meta.env.BASE_URL + DATA.avatar;

// Scene state. The phase token prevents stale animations from changing newer selections.
let focus = 5,
  selected = null,
  visible = [],
  playing = false,
  phase = 0,
  animation = null,
  timer = null,
  scale = 1;

// Render the cover carousel and shelf buttons.
DATA.albums.forEach((a, i) => {
  const b = document.createElement("button");
  b.className = "album";
  b.setAttribute("aria-label", `${a.title} by ${a.artist}`);
  b.innerHTML = `<img src="${a.cover}" alt="${a.title}" draggable="false"><div class="caption"><b>${a.artist}</b><span>${a.title}</span><em>${a.year}</em></div>`;
  b.onclick = () => {
    if (dragMoved) return;
    i === focus ? pull(a) : setFocus(i);
  };
  row.append(b);
});
records.forEach((a) => {
  const b = document.createElement("button");
  b.className = "spine";
  b.setAttribute("aria-label", `${a.title} by ${a.artist}`);
  b.style.cssText = `--color:${a.color};--text:${light(a.color) ? "#17181c" : "#f6f3ec"};--height:${101 + ((a.index * 7) % 11)}px;--lean:${(((a.index * 13) % 18) - 8.5) / 10}deg`;
  b.innerHTML = `<span class="spine-copy">${a.title}<span>${a.artist}</span></span><span class="glyph"></span><span class="tooltip"><b>${a.title}</b><span>${a.artist}</span></span>`;
  b.onclick = () => pull(a);
  a.button = b;
  shelf.append(b);
});

// Carousel positioning and responsive canvas layout.
function setFocus(i) {
  focus = (i + 12) % 12;
  [...row.children].forEach((b, j) => {
    b.classList.toggle("focused", j === focus);
    b.setAttribute("aria-current", j === focus ? "true" : "false");
  });
  row.style.transform = `translateX(${-focus * 129 - 82}px)`;
}
function layout() {
  const w = innerWidth,
    h = innerHeight;
  scale = Math.max(w / 1600, h / 893);
  const x = (w - 1600 * scale) / 2,
    y = (h - 893 * scale) / 2;
  scene.style.transform = `translate(${x}px,${y}px) scale(${scale})`;
  const left = Math.max(240, -x / scale + 8),
    right = Math.min(1265, (w - x) / scale - 8);
  wall.style.left = left + "px";
  wall.style.width = right - left + "px";
  wall.classList.toggle("compact", right - left < 700);
  const sl = Math.max(420, -x / scale + 8),
    sr = Math.min(1226, (w - x) / scale - 8);
  const count = Math.max(1, Math.min(44, Math.floor((sr - sl) / 18.3)));
  shelf.style.left = sl + "px";
  visible = records.slice(0, count);
  records.forEach((a, i) => (a.button.hidden = i >= count));
  if (selected && !visible.includes(selected)) putBack();
  setFocus(focus);
}

// Accessible announcements and player icons.
function announce(t) {
  $("#announcement").textContent = t;
}
function icon(name) {
  return `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${name === "play" ? '<path d="m8 5 12 7-12 7Z"/>' : name === "pause" ? '<path d="M6 5h4v14H6zm8 0h4v14h-4Z"/>' : name === "previous" ? '<path d="M5 5h2v14H5zm14 0v14L8 12Z"/>' : '<path d="M17 5h2v14h-2zM5 5l11 7-11 7Z"/>'}</svg>`;
}
$("#previous").innerHTML = icon("previous");
$("#next").innerHTML = icon("next");

// Playback controls and sleeve animation lifecycle.
function stop() {
  playing = false;
  audioStop();
  wall.classList.remove("playing");
  $("#play").innerHTML = icon("play");
  $("#play").setAttribute("aria-label", "Play record");
  $("#disc").setAttribute("aria-label", "Play record");
}
function origin(a) {
  const r = a.button.getBoundingClientRect(),
    w = wall.getBoundingClientRect();
  return {
    x: (r.left + r.width / 2 - w.left) / scale - (wall.clientWidth / 2 - 30),
    y: (r.top + r.height / 2 - w.top) / scale - 273,
    sx: 17.4 / 260,
    sy: a.button.offsetHeight / 260,
  };
}
function pull(a) {
  const token = ++phase;
  clearTimeout(timer);
  animation?.cancel();
  stop();
  selected?.button.classList.remove("selected");
  selected = a;
  a.button.classList.add("selected");
  wall.classList.remove("landed");
  wall.classList.add("out");
  $(".row-window").inert = true;
  $("#wall-view").setAttribute("aria-pressed", "false");
  $("#shelf-view").setAttribute("aria-pressed", "true");
  $("#sleeve img").src = a.cover;
  $("#sleeve img").alt = `${a.title} sleeve`;
  $(".label").style.setProperty("--label", a.color);
  $(".label").textContent = a.artist;
  $(".label").style.color = light(a.color) ? "#17181c" : "#f6f3ec";
  $(".details .artist").textContent = a.artist;
  $(".details h1").textContent = a.title;
  $(".meta").textContent = `${a.grade} · LP · €${a.price} · ${a.year}`;
  $(".track img").src = a.cover;
  $(".track-copy div").textContent = `${a.title} · ${a.artist}`;
  $(".track-copy small").textContent = a.track;
  const o = origin(a);
  animation = $("#sleeve").animate(
    [
      {
        transform: `translate(${o.x}px,${o.y}px) scale(${o.sx},${o.sy})`,
        filter: "brightness(.7)",
      },
      {
        transform: `translate(${o.x * 0.3}px,${o.y * 0.2}px) scale(.25,.9)`,
        filter: "brightness(.9)",
        offset: 0.55,
      },
      { transform: "none", filter: "brightness(1)" },
    ],
    { duration: reduced.matches ? 0 : 820, easing: "cubic-bezier(.3,.7,.2,1)" },
  );
  animation.finished
    .then(() => {
      if (token === phase) {
        wall.classList.add("landed");
        announce(`${a.title} by ${a.artist}. Ready to play.`);
      }
    })
    .catch(() => {});
}
function putBack() {
  if (!selected) return;
  const a = selected,
    token = ++phase;
  clearTimeout(timer);
  animation?.cancel();
  stop();
  wall.classList.remove("landed");
  timer = setTimeout(
    () => {
      const o = origin(a);
      animation = $("#sleeve").animate(
        [
          { transform: "none", filter: "brightness(1)" },
          {
            transform: `translate(${o.x}px,${o.y}px) scale(${o.sx},${o.sy})`,
            filter: "brightness(.7)",
          },
        ],
        {
          duration: reduced.matches ? 0 : 520,
          easing: "cubic-bezier(.3,.7,.2,1)",
          fill: "forwards",
        },
      );
      animation.finished
        .then(() => {
          if (token !== phase) return;
          animation.cancel();
          selected = null;
          a.button.classList.remove("selected");
          wall.classList.remove("out");
          $(".row-window").inert = false;
          $("#wall-view").setAttribute("aria-pressed", "true");
          $("#shelf-view").setAttribute("aria-pressed", "false");
          announce("Record returned to the shelf");
        })
        .catch(() => {});
    },
    reduced.matches ? 0 : 220,
  );
}
function step(d) {
  if (selected) {
    let i = visible.indexOf(selected);
    pull(visible[(i + d + visible.length) % visible.length]);
  } else setFocus(focus + d);
}

// Web Audio synthesis: pad, vinyl crackle, and arpeggio.
let audioContext, voice, sequence;
function audioStop() {
  clearInterval(sequence);
  if (!voice) return;
  const old = voice;
  voice = null;
  const now = audioContext.currentTime;
  old.gain.gain.cancelScheduledValues(now);
  old.gain.gain.setTargetAtTime(0, now, 0.07);
  setTimeout(() => {
    old.sources.forEach((s) => {
      try {
        s.stop();
      } catch {}
    });
    old.gain.disconnect();
  }, 300);
}
async function audioStart(a) {
  audioContext ??= new (window.AudioContext || window.webkitAudioContext)();
  await audioContext.resume();
  if (!playing || selected !== a) return;
  const ctx = audioContext,
    now = ctx.currentTime,
    gain = ctx.createGain();
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(0.22, now + 1.2);
  gain.connect(ctx.destination);
  const v = (voice = { gain, sources: [] });
  const root = 110 * Math.pow(2, (a.index % 12) / 12);
  [1, 1.25, 1.5].forEach((r) => {
    const o = ctx.createOscillator(),
      g = ctx.createGain();
    o.type = "triangle";
    o.frequency.value = root * r;
    g.gain.value = 0.055;
    o.connect(g).connect(gain);
    o.start();
    v.sources.push(o);
  });
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate),
    samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++)
    samples[i] = (Math.random() - 0.5) * (Math.random() > 0.998 ? 0.2 : 0.009);
  const noise = ctx.createBufferSource(),
    filter = ctx.createBiquadFilter();
  noise.buffer = buffer;
  noise.loop = true;
  filter.type = "lowpass";
  filter.frequency.value = 3000;
  noise.connect(filter).connect(gain);
  noise.start();
  v.sources.push(noise);
  let n = 0;
  const notes = [0, 3, 5, 7, 10, 12];
  const tick = () => {
    if (voice !== v) return;
    const t = ctx.currentTime,
      o = ctx.createOscillator(),
      g = ctx.createGain();
    o.type = "sine";
    o.frequency.value =
      root *
      2 *
      Math.pow(2, notes[(n++ * (1 + (a.index % 2)) + a.index) % 6] / 12);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.14, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.7);
    o.connect(g).connect(gain);
    o.start();
    o.stop(t + 0.75);
    o.onended = () => {
      o.disconnect();
      g.disconnect();
    };
  };
  tick();
  sequence = setInterval(tick, 60000 / (72 + (a.index % 8) * 6) / 2);
}
async function togglePlay() {
  if (!selected) return;
  if (playing) {
    stop();
    return;
  }
  playing = true;
  wall.classList.add("playing");
  $("#play").innerHTML = icon("pause");
  $("#play").setAttribute("aria-label", "Pause record");
  $("#disc").setAttribute("aria-label", "Pause record");
  try {
    await audioStart(selected);
  } catch {
    stop();
    announce("Audio is unavailable in this browser.");
  }
}

// Button, pointer, wheel, and keyboard interactions.
$("#play").onclick = togglePlay;
$("#disc").onclick = togglePlay;
$("#sleeve").onclick = putBack;
$("#wall-view").onclick = putBack;
$("#shelf-view").onclick = () => {
  if (!selected) pull(DATA.albums[focus]);
};
$("#previous").onclick = () => step(-1);
$("#next").onclick = () => step(1);
let dragStart = null,
  dragFocus = 0,
  dragMoved = false;
const viewport = $(".row-window");
viewport.onpointerdown = (e) => {
  dragStart = e.clientX;
  dragFocus = focus;
  dragMoved = false;
  viewport.classList.add("dragging");
};
viewport.onpointermove = (e) => {
  if (dragStart === null) return;
  const delta = (e.clientX - dragStart) / scale;
  if (Math.abs(delta) > 8) {
    dragMoved = true;
    viewport.setPointerCapture(e.pointerId);
    setFocus(dragFocus - Math.round(delta / 129));
  }
};
function endDrag() {
  dragStart = null;
  viewport.classList.remove("dragging");
  setTimeout(() => (dragMoved = false), 0);
}
viewport.onpointerup = endDrag;
viewport.onpointercancel = endDrag;
let wheelTimer = 0;
viewport.addEventListener(
  "wheel",
  (e) => {
    e.preventDefault();
    if (Date.now() - wheelTimer < 350) return;
    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (Math.abs(delta) < 3) return;
    wheelTimer = Date.now();
    step(Math.sign(delta));
  },
  { passive: false },
);
document.addEventListener("keydown", (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
    e.preventDefault();
    step(e.key === "ArrowLeft" ? -1 : 1);
  }
  if (e.key === "Escape") putBack();
  if (e.code === "Space") {
    e.preventDefault();
    togglePlay();
  }
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stop();
});

// Live clock and initial application setup.
function clock() {
  const d = new Date();
  $("#time").textContent = d.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });
  $("#date").textContent = d
    .toLocaleDateString("en-GB", {
      weekday: "long",
      day: "numeric",
      month: "long",
    })
    .replace(",", "");
}
clock();
setInterval(clock, 15000);
addEventListener("resize", layout);
stop();
layout();
