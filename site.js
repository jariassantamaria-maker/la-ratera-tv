const clips = [...document.querySelectorAll('.loop')];
const motion = document.querySelector('#motion');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const dialog = document.querySelector('dialog');
const detail = dialog.querySelector('video');
const photoDetail = dialog.querySelector('img');
let playing = !reduceMotion.matches;

function updatePlayback() {
  motion.textContent = playing ? 'Pausar videos' : 'Reproducir videos';
  for (const clip of clips) {
    if (playing && !dialog.open && !clip.closest('[hidden]')) {
      clip.play().catch(() => {
        if (clip.id === 'portada' && playing && !dialog.open) {
          playing = false;
          updatePlayback();
        }
      });
    } else {
      clip.pause();
    }
  }
}

const soundPreview = document.querySelector('.video-fallback');
const soundPreviewVideo = soundPreview.nextElementSibling;
soundPreviewVideo.addEventListener('playing', () => { soundPreview.hidden = true; });
soundPreviewVideo.querySelector('source').addEventListener('error', () => {
  soundPreview.hidden = false;
});

motion.hidden = false;
motion.addEventListener('click', () => {
  playing = !playing;
  updatePlayback();
});
reduceMotion.addEventListener('change', ({ matches }) => {
  playing = !matches;
  updatePlayback();
});
updatePlayback();

document.querySelectorAll('.look').forEach((look) => {
  look.addEventListener('click', () => {
    const clip = look.querySelector('video');
    detail.hidden = false;
    photoDetail.hidden = true;
    const withSound = look.hasAttribute('data-sound');
    detail.muted = !withSound;
    if (clip.poster) detail.poster = clip.poster;
    else detail.removeAttribute('poster');
    detail.src = clip.querySelector('source').src;
    dialog.showModal();
    updatePlayback();
    if (withSound || playing) detail.play().catch(() => {});
  });
});
document.querySelectorAll('.photo').forEach((photo) => {
  photo.addEventListener('click', () => {
    const image = photo.querySelector('img');
    detail.hidden = true;
    photoDetail.hidden = false;
    photoDetail.src = image.currentSrc || image.src;
    photoDetail.alt = image.alt;
    dialog.showModal();
    updatePlayback();
  });
});

dialog.addEventListener('close', () => {
  detail.pause();
  detail.removeAttribute('src');
  detail.load();
  photoDetail.removeAttribute('src');
  updatePlayback();
});

const rat = document.querySelector('.rat');
const letterGroups = [...document.querySelectorAll('.stolen-letters')];
const note = document.querySelector('#rat-note');
let stealing = false;

async function stealLetter() {
  if (stealing || reduceMotion.matches) return;
  const thief = document.createElement('span');
  thief.className = 'rat-thief';
  thief.setAttribute('aria-hidden', 'true');
  const sprite = rat.querySelector('img').cloneNode();
  const loot = document.createElement('span');
  thief.append(sprite, loot);
  const first = letterGroups[0].getBoundingClientRect();
  thief.style.left = `${first.left}px`;
  thief.style.top = `${first.top}px`;
  thief.style.fontSize = getComputedStyle(letterGroups[0]).fontSize;
  document.body.append(thief);

  stealing = true;
  let position = 'translate(0, 0)';
  try {
    for (const letters of letterGroups) {
      const target = letters.getBoundingClientRect();
      const next = `translate(${target.left - first.left}px, ${target.top - first.top}px)`;
      const hop = thief.animate([{ transform: position }, { transform: next }], {
        duration: 190, easing: 'steps(4, end)', fill: 'forwards',
      });
      await hop.finished;
      thief.style.transform = next;
      hop.cancel();
      position = next;
      letters.style.visibility = 'hidden';
      loot.textContent += (loot.textContent ? ' ' : '') + letters.textContent.toUpperCase();
    }
    const target = rat.getBoundingClientRect();
    await thief.animate([
      { transform: position, opacity: 1 },
      { transform: `translate(${target.left - first.left}px, ${target.top - first.top}px) scale(.55)`, opacity: 0 },
    ], { duration: 420, easing: 'steps(7, end)', fill: 'forwards' }).finished;
  } finally {
    thief.remove();
    letterGroups.forEach((letters) => { letters.style.visibility = ''; });
    stealing = false;
  }
}

const looks = document.querySelector('#looks');
function discoverRat(event) {
  if (event.pointerType !== 'mouse' || reduceMotion.matches || stealing || rat.contains(event.target)) return;
  const title = looks.querySelector('#looks-title').getBoundingClientRect();
  if (title.top < 0 || title.bottom > window.innerHeight) return;
  looks.removeEventListener('pointermove', discoverRat);
  void stealLetter();
}

looks.addEventListener('pointermove', discoverRat, { passive: true });

const fxToggle = document.querySelector('.fx-toggle');
const biteSounds = [...document.querySelectorAll('#rat-squeak, #rat-short-squeak, #rat-scratch')];
let biteSoundIndex = 0;
const ratSteps = document.querySelector('#rat-steps');
biteSounds.forEach((sound) => { sound.volume = 0.48; });
ratSteps.volume = 0.55;

fxToggle.hidden = false;
fxToggle.addEventListener('click', () => {
  const enabled = fxToggle.getAttribute('aria-pressed') !== 'true';
  fxToggle.setAttribute('aria-pressed', String(enabled));
  if (enabled) {
    playRatSound(ratSteps);
    playBiteSound();
  } else {
    ratSteps.pause();
    biteSounds.forEach((sound) => sound.pause());
  }
});

function playRatSound(sound) {
  if (dialog.open || fxToggle.getAttribute('aria-pressed') !== 'true') return;
  sound.currentTime = 0;
  sound.play().catch(() => {});
}

function playBiteSound() {
  if (dialog.open || fxToggle.getAttribute('aria-pressed') !== 'true') return;
  playRatSound(biteSounds[biteSoundIndex]);
  biteSoundIndex = (biteSoundIndex + 1) % biteSounds.length;
}

async function biteLook(card, media) {
  const sprite = rat.querySelector('img').cloneNode();
  sprite.className = 'rat-biter';
  const burst = document.createElement('span');
  burst.className = 'bite-burst';
  burst.setAttribute('aria-hidden', 'true');
  burst.append(sprite);
  for (let index = 0; index < 8; index += 1) {
    const crumb = document.createElement('i');
    const angle = index * Math.PI / 4;
    const radius = 32 + (index % 3) * 13;
    crumb.style.setProperty('--x', `${Math.cos(angle) * radius}px`);
    crumb.style.setProperty('--y', `${Math.sin(angle) * radius}px`);
    burst.append(crumb);
  }

  stealing = true;
  card.classList.add('is-being-bitten');
  card.append(burst);
  playRatSound(ratSteps);
  try {
    await sprite.animate([
      { transform: 'translate(55%, -85%) scale(.55)', opacity: 0 },
      { transform: 'translate(15%, -38%) rotate(-12deg)', opacity: 1, offset: 0.58 },
      { transform: 'translate(-9%, 0) rotate(12deg) scale(1.18)', opacity: 1 },
    ], { duration: 260, easing: 'steps(6, end)', fill: 'forwards' }).finished;

    playBiteSound();
    media.classList.add('has-pixel-bite');
    burst.classList.add('scattered');
    await sprite.animate([
      { transform: 'translate(-9%, 0) rotate(12deg) scale(1.18)', opacity: 1 },
      { transform: 'translate(-9%, 0) rotate(-8deg)', opacity: 1, offset: 0.32 },
      { transform: 'translate(-65%, 65%) scale(.6)', opacity: 0, offset: 0.65 },
      { transform: 'translate(-65%, 65%) scale(.6)', opacity: 0 },
    ], { duration: 720, easing: 'steps(10, end)', fill: 'forwards' }).finished;
    media.classList.remove('has-pixel-bite');
    await media.animate([
      { transform: 'scale(.97)' },
      { transform: 'none' },
    ], { duration: 150, easing: 'steps(4, end)' }).finished;
  } finally {
    media.classList.remove('has-pixel-bite');
    burst.remove();
    card.classList.remove('is-being-bitten');
    stealing = false;
  }
}

const mediaCards = [...document.querySelectorAll('.gallery :is(.look, .photo)')];
mediaCards.forEach((card) => {
  const media = card.querySelector('video, img');
  card.addEventListener('pointerenter', (event) => {
    if (event.pointerType !== 'mouse' || reduceMotion.matches || card.classList.contains('is-being-bitten')) return;
    const center = card.getBoundingClientRect().left + card.clientWidth / 2;
    const direction = center < window.innerWidth / 2 ? 1 : -1;
    media.animate([
      { transform: 'none' },
      { transform: `translate(${direction * 5}px, -3px) rotate(${direction * 1.5}deg)` },
      { transform: 'none' },
    ], { duration: 310, easing: 'ease-out' });
  });
});

let lastScrollY = window.scrollY;
let scrollFrame = 0;
let lastScrollTheft = -Infinity;
const scrolledPast = new WeakSet();

window.addEventListener('scroll', () => {
  if (scrollFrame) return;
  scrollFrame = requestAnimationFrame(() => {
    scrollFrame = 0;
    const currentY = window.scrollY;
    const downward = currentY > lastScrollY;
    lastScrollY = currentY;
    if (!downward || stealing || dialog.open || reduceMotion.matches) return;

    const now = performance.now();
    if (now - lastScrollTheft < 2800) return;

    const topZone = Math.min(window.innerHeight * 0.22, 150);
    const card = mediaCards.find((candidate) => {
      if (scrolledPast.has(candidate) || looks.contains(candidate) || candidate.closest('.channel-tv')) return false;
      const bounds = candidate.getBoundingClientRect();
      return bounds.top <= topZone && bounds.bottom > topZone + 50;
    });
    if (!card) return;

    scrolledPast.add(card);
    lastScrollTheft = now;
    void biteLook(card, card.querySelector('video, img'));
  });
}, { passive: true });

const lootGroups = [...looks.querySelectorAll(':scope > :is(.grid, .look-mosaic)')];
const lootCards = [
  ...lootGroups[2].children,
  ...lootGroups[0].children,
  ...lootGroups[1].children,
];
const loot = document.createElement('div');
loot.className = 'loot';
loot.innerHTML = `
  <div class="loot-stage">
    <button class="loot-arrow" type="button" data-step="-1" aria-label="Pieza anterior">‹</button>
    <div class="loot-feature"></div>
    <button class="loot-arrow" type="button" data-step="1" aria-label="Pieza siguiente">›</button>
  </div>
  <p class="sr-only loot-status" aria-live="polite"></p>
  <div class="loot-strip" role="group" aria-label="Elegir una pieza de la paca de la ratera"></div>
`;
lootGroups[0].before(loot);
const feature = loot.querySelector('.loot-feature');
const strip = loot.querySelector('.loot-strip');
const lootStatus = loot.querySelector('.loot-status');
let selected = -1;
const thumbnails = lootCards.map((card, index) => {
  const media = card.querySelector('img, video');
  const thumbnail = document.createElement('button');
  const image = document.createElement('img');
  thumbnail.type = 'button';
  thumbnail.setAttribute('aria-label', media.alt || card.getAttribute('aria-label'));
  image.src = media.poster || media.src;
  image.alt = '';
  image.loading = 'lazy';
  thumbnail.append(image);
  thumbnail.addEventListener('click', () => selectLoot(index));
  strip.append(thumbnail);
  return thumbnail;
});

function selectLoot(index) {
  const next = (index + lootCards.length) % lootCards.length;
  if (next === selected || stealing) return false;
  if (selected >= 0) {
    stash.append(lootCards[selected]);
    thumbnails[selected].removeAttribute('aria-current');
  }
  selected = next;
  feature.append(lootCards[selected]);
  const thumbnail = thumbnails[selected];
  thumbnail.setAttribute('aria-current', 'true');
  const thumbBounds = thumbnail.getBoundingClientRect();
  const stripBounds = strip.getBoundingClientRect();
  strip.scrollLeft += thumbBounds.left - stripBounds.left - (strip.clientWidth - thumbnail.offsetWidth) / 2;
  strip.scrollTop += thumbBounds.top - stripBounds.top - (strip.clientHeight - thumbnail.offsetHeight) / 2;
  lootStatus.textContent = `Pieza ${selected + 1} de ${lootCards.length}`;
  updatePlayback();
  return true;
}

const stash = document.createElement('div');
stash.hidden = true;
loot.after(stash);
lootGroups.forEach((group) => group.remove());
stash.append(...lootCards);
selectLoot(0);

loot.querySelectorAll('[data-step]').forEach((arrow) => {
  arrow.addEventListener('click', () => selectLoot(selected + Number(arrow.dataset.step)));
});

let swipeStart;
let swiped = false;
feature.addEventListener('touchstart', ({ touches }) => {
  swiped = false;
  swipeStart = touches[0];
}, { passive: true });
feature.addEventListener('touchend', ({ changedTouches }) => {
  if (!swipeStart) return;
  const dx = changedTouches[0].clientX - swipeStart.clientX;
  const dy = changedTouches[0].clientY - swipeStart.clientY;
  swipeStart = undefined;
  if (Math.abs(dx) < 45 || Math.abs(dx) <= Math.abs(dy)) return;
  swiped = selectLoot(selected + (dx < 0 ? 1 : -1));
}, { passive: true });
feature.addEventListener('click', (event) => {
  if (!swiped) return;
  swiped = false;
  event.stopPropagation();
}, true);

rat.addEventListener('click', async () => {
  if (stealing || rat.disabled) return;
  const next = selected + 1 + Math.floor(Math.random() * (lootCards.length - 1));
  if (!reduceMotion.matches) {
    rat.disabled = true;
    try {
      await stealLetter();
      const current = lootCards[selected];
      await biteLook(current, current.querySelector('img, video'));
    } finally {
      rat.disabled = false;
    }
  }
  if (selectLoot(next)) {
    note.textContent = 'La rata eligió una pieza de la paca de la ratera.';
    lootCards[selected].focus({ preventScroll: true });
  }
});

const channelGrid = document.querySelector('#actuaciones > .grid');
const channels = [...channelGrid.children];
const cumbiaFiles = [
  'el-paso-del-gigante',
  'tiene-espinas-el-rosal',
  'el-baile-del-perrito',
  'la-carcacha',
  'la-ventanita',
  'desvelado',
  'nunca-es-suficiente',
  'ramito-de-violetas',
  'cumbia-pajaritos',
];
for (let i = cumbiaFiles.length - 1; i > 0; i -= 1) {
  const j = Math.floor(Math.random() * (i + 1));
  [cumbiaFiles[i], cumbiaFiles[j]] = [cumbiaFiles[j], cumbiaFiles[i]];
}
const silentChannels = channels.filter((card) => !card.hasAttribute('data-sound'));
const cumbiasByChannel = new Map(silentChannels.map((card, index) => [
  card, `assets/cumbias/${cumbiaFiles[index]}.mp3`,
]));
const television = document.createElement('div');
television.className = 'channel-tv';
television.innerHTML = `
  <div class="tube-cabinet">
    <img class="tv-antenna" src="assets/antenna-pixel.png" alt="">
    <div class="channel-screen">
      <div class="channel-picture"></div>
      <span class="tv-static" aria-hidden="true"></span>
    </div>
    <div class="tv-speaker" aria-hidden="true"></div>
    <span class="tv-led" aria-hidden="true"></span>
  </div>
  <div class="channel-remote" role="group" aria-label="Control de televisión">
    <button type="button" class="tv-power" aria-label="Encendido de la televisión" aria-pressed="true" title="Prender o apagar"><span aria-hidden="true">⏻</span></button>
    <button type="button" class="static-toggle" aria-label="Silenciar música y estática de la televisión" aria-pressed="false" title="Silenciar música y estática"><span aria-hidden="true">MUTE</span></button>
    <button type="button" data-channel-step="1" aria-label="Subir de canal" title="Subir de canal"><span class="pixel-arrow" aria-hidden="true"></span></button>
    <button type="button" data-channel-step="-1" aria-label="Bajar de canal" title="Bajar de canal"><span class="pixel-arrow" aria-hidden="true"></span></button>
  </div>
  <div class="antenna-tuner">
    <label for="antenna-angle">Sintoniza la antena</label>
    <input id="antenna-angle" type="range" min="0" max="100" value="18">
    <output id="antenna-discovery" aria-live="polite"></output>
  </div>
  <p class="sr-only channel-status" role="status"></p>
`;
const picture = television.querySelector('.channel-picture');
const stationSong = document.querySelector('#station-song');
const dedragVideo = document.querySelector('.drag-with-me-video');
const cumbiaAudio = new Audio();
cumbiaAudio.preload = 'none';
cumbiaAudio.loop = true;
cumbiaAudio.volume = .8;
let cumbiaTrack;
let televisionVisible = false;
const staticLayer = television.querySelector('.tv-static');
const staticToggle = television.querySelector('.static-toggle');
const powerButton = television.querySelector('.tv-power');
const channelStatus = television.querySelector('.channel-status');
const antenna = television.querySelector('.tv-antenna');
const tuner = television.querySelector('#antenna-angle');
const discovery = television.querySelector('#antenna-discovery');
const secretCard = document.querySelector('#secret-channel .look');
let secretUnlocked = false;
let lastAntennaNoise = -Infinity;
channelGrid.before(television);
channelGrid.hidden = true;
channelGrid.style.display = 'none';

let channelIndex = 0;
let staticAudio;
let staticSource;
let poweredOn = true;
let tuneTimer;
const signalLossMs = 1150;
function playRemoteClick() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return;
  try {
    staticAudio ||= new AudioContextClass();
    const click = () => {
      const buffer = staticAudio.createBuffer(1, Math.round(staticAudio.sampleRate * .055), staticAudio.sampleRate);
      const samples = buffer.getChannelData(0);
      for (let i = 0; i < samples.length; i += 1) {
        const time = i / staticAudio.sampleRate;
        const snap = (Math.random() * 2 - 1) * Math.exp(-time * 185);
        const thump = Math.sin(time * Math.PI * 2 * 630) * Math.exp(-time * 115);
        samples[i] = .24 * snap + .12 * thump;
      }
      const source = staticAudio.createBufferSource();
      source.buffer = buffer;
      source.connect(staticAudio.destination);
      source.start();
    };
    if (staticAudio.state === 'running') click();
    else staticAudio.resume().then(click).catch(() => {});
  } catch {
    // El control funciona si el navegador bloquea el sonido.
  }
}

function playStatic(antennaNoise = false, strength = 1) {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass || staticToggle.getAttribute('aria-pressed') === 'true') return;
  try {
    staticAudio ||= new AudioContextClass();
    const startSound = () => {
      if (!poweredOn || (!antennaNoise && tuneTimer === undefined) || staticToggle.getAttribute('aria-pressed') === 'true') return;
      staticSource?.stop();
      const buffer = staticAudio.createBuffer(1, Math.floor(staticAudio.sampleRate * (antennaNoise ? .16 : signalLossMs / 1000)), staticAudio.sampleRate);
      const samples = buffer.getChannelData(0);
      for (let i = 0; i < samples.length; i += 1) {
        const progress = i / samples.length;
        const envelope = Math.min(1, progress * 65, (1 - progress) * 12);
        const flutter = .68 + .32 * Math.sin(progress * 43) ** 2;
        samples[i] = (Math.random() * 2 - 1) * envelope * flutter;
      }
      const source = staticAudio.createBufferSource();
      const volume = staticAudio.createGain();
      volume.gain.value = .13 * strength;
      source.buffer = buffer;
      source.connect(volume).connect(staticAudio.destination);
      staticSource = source;
      source.onended = () => {
        if (staticSource === source) staticSource = undefined;
      };
      source.start();
    };
    if (staticAudio.state === 'running') startSound();
    else staticAudio.resume().then(startSound).catch(() => {});
  } catch {
    // El cambio de canal sigue disponible si el navegador bloquea el audio.
  }
}

function updateCumbia() {
  const muted = staticToggle.getAttribute('aria-pressed') === 'true';
  const dedragHasSound = !dedragVideo.paused && !dedragVideo.muted && dedragVideo.volume > 0;
  if (!cumbiaTrack || muted || !televisionVisible || !poweredOn || tuneTimer !== undefined
      || dialog.open || dedragHasSound || document.hidden) {
    cumbiaAudio.pause();
    return;
  }
  if (cumbiaAudio.paused) cumbiaAudio.play().catch(() => {});
}

function tuneChannel(index) {
  channelIndex = (index + channels.length) % channels.length;
  const current = picture.firstElementChild;
  if (current) channelGrid.append(current);
  staticLayer.style.removeProperty('opacity');
  const card = channels[channelIndex];
  picture.append(card);
  const track = cumbiasByChannel.get(card);
  if (track !== cumbiaTrack) {
    cumbiaAudio.pause();
    cumbiaTrack = track;
    if (track) cumbiaAudio.src = track;
    else {
      cumbiaAudio.removeAttribute('src');
      cumbiaAudio.load();
    }
  }
  updateCumbia();
  channelStatus.textContent = `Canal ${channelIndex + 1} de ${channels.length}`;
  updatePlayback();
}

staticToggle.addEventListener('click', () => {
  playRemoteClick();
  const muted = staticToggle.getAttribute('aria-pressed') !== 'true';
  staticToggle.setAttribute('aria-pressed', String(muted));
  if (muted) staticSource?.stop();
  updateCumbia();
});
const channelButtons = [...television.querySelectorAll('[data-channel-step]')];

function updateRemote() {
  const tuning = tuneTimer !== undefined;
  picture.inert = tuning || !poweredOn;
  tuner.disabled = tuning || !poweredOn || secretUnlocked;
  staticLayer.classList.toggle('is-tuning', tuning);
  updateCumbia();
  for (const button of channelButtons) {
    button.setAttribute('aria-disabled', String(tuning || !poweredOn));
  }
}

powerButton.addEventListener('click', () => {
  playRemoteClick();
  poweredOn = !poweredOn;
  powerButton.setAttribute('aria-pressed', String(poweredOn));
  television.classList.toggle('is-off', !poweredOn);
  picture.hidden = !poweredOn;
  if (poweredOn) {
    tuneChannel(channelIndex);
  } else {
    window.clearTimeout(tuneTimer);
    tuneTimer = undefined;
    staticSource?.stop();
    channelStatus.textContent = 'Televisión apagada';
    updatePlayback();
  }
  updateRemote();
});

channelButtons.forEach((button) => {
  button.addEventListener('click', () => {
    if (!poweredOn || tuneTimer !== undefined) return;
    playRemoteClick();
    staticLayer.style.removeProperty('opacity');
    tuneTimer = window.setTimeout(() => {
      tuneTimer = undefined;
      tuneChannel(channelIndex + Number(button.dataset.channelStep));
      updateRemote();
    }, signalLossMs);
    updateRemote();
    playStatic();
  });
});
function adjustAntenna() {
  if (tuner.disabled) return;
  const angle = Number(tuner.value);
  antenna.style.setProperty('--antenna-angle', `${(angle - 50) * .42}deg`);
  const distance = Math.abs(angle - 72);
  if (distance <= 3) {
    staticSource?.stop();
    secretUnlocked = true;
    channels.push(secretCard);
    tuneChannel(channels.length - 1);
    discovery.textContent = '¡Ya agarró, no le muevas!';
    updateRemote();
    return;
  }
  staticLayer.style.opacity = String(Math.min(.85, distance / 46));
  const now = performance.now();
  if (now - lastAntennaNoise > 160) {
    lastAntennaNoise = now;
    playStatic(true, Math.max(.18, Math.min(1, distance / 30)));
  }
}

tuner.addEventListener('input', adjustAntenna);
antenna.addEventListener('pointerdown', (event) => {
  if (tuner.disabled || event.button !== 0) return;
  antenna.setPointerCapture(event.pointerId);
  tuner.focus({ preventScroll: true });
});
antenna.addEventListener('pointermove', (event) => {
  if (!antenna.hasPointerCapture(event.pointerId) || tuner.disabled) return;
  const bounds = television.querySelector('.tube-cabinet').getBoundingClientRect();
  tuner.value = String(Math.round((event.clientX - bounds.left) / bounds.width * 100));
  adjustAntenna();
});
powerButton.addEventListener('click', () => {
  if (!poweredOn) staticLayer.style.removeProperty('opacity');
});
tuneChannel(0);
updateRemote();

const televisionObserver = new IntersectionObserver(([entry]) => {
  televisionVisible = entry.isIntersecting && entry.intersectionRatio >= .15;
  updateCumbia();
}, { threshold: [.15] });
televisionObserver.observe(television.querySelector('.channel-screen'));
television.addEventListener('click', updateCumbia);
document.addEventListener('visibilitychange', updateCumbia);
new MutationObserver(updateCumbia).observe(dialog, { attributes: true, attributeFilter: ['open'] });
dedragVideo.addEventListener('play', updateCumbia);
dedragVideo.addEventListener('pause', updateCumbia);
dedragVideo.addEventListener('volumechange', updateCumbia);
cumbiaAudio.addEventListener('play', () => stationSong.pause());

const stationPlayer = document.querySelector('.station-player');
const stationPlay = document.querySelector('#station-play');
const stationVolume = document.querySelector('#station-volume');
const stationMessage = stationPlayer.querySelector('.station-message');
const videosWithAudio = [detail, dedragVideo];

function setStationVolume() {
  stationSong.volume = Number(stationVolume.value) / 100;
}

function pauseStationForVideo(video) {
  if (!video.paused && !video.muted && video.volume > 0 && !stationSong.paused) {
    stationSong.pause();
  }
}

setStationVolume();
stationVolume.addEventListener('input', setStationVolume);
const stationAutoplay = new AbortController();
const cancelStationAutoplay = () => stationAutoplay.abort();

stationPlay.addEventListener('click', async () => {
  cancelStationAutoplay();
  if (!stationSong.paused) {
    stationSong.pause();
    return;
  }
  stationMessage.textContent = '';
  try {
    await stationSong.play();
  } catch (error) {
    if (error.name !== 'AbortError') stationMessage.textContent = 'No se pudo reproducir la rola.';
  }
});
stationSong.addEventListener('play', () => {
  cancelStationAutoplay();
  cumbiaAudio.pause();
  for (const video of videosWithAudio) {
    if (!video.paused && !video.muted && video.volume > 0) video.pause();
  }
  stationPlay.textContent = 'Ⅱ Pausar la rola';
});
stationSong.addEventListener('pause', () => {
  stationPlay.textContent = '▶ Prender la rola';
});
for (const video of videosWithAudio) {
  video.addEventListener('play', () => pauseStationForVideo(video));
  video.addEventListener('volumechange', () => pauseStationForVideo(video));
}
stationPlayer.hidden = false;

stationSong.play().catch((error) => {
  if (error.name !== 'NotAllowedError' || stationAutoplay.signal.aborted) return;
  document.addEventListener('click', (event) => {
    if (!event.isTrusted) return;
    cancelStationAutoplay();
    if (dialog.open || !cumbiaAudio.paused || event.target.closest(
      '.channel-tv, .drag-with-me-video, [data-sound], .ouija-pointer',
    )) return;
    stationSong.play().catch(() => {});
  }, { signal: stationAutoplay.signal });
});

const ouijaScream = document.querySelector('#ouija-scream');
document.querySelector('.ouija-pointer').addEventListener('click', () => {
  ouijaScream.currentTime = 0;
  ouijaScream.play().catch(() => {});
});
