'use strict';
// All text, controls and assets run locally; no external services are required.
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const chapters = $$('.chapter');
const dots = $$('.chapter-dots button');
const chapterNames = ['Beginning', 'Letter', 'Memory', 'Music', 'Surprises', 'Forever'];
let currentChapter = 0;

// Gentle decorative hearts, stars, and rose petals.
const ambient = $('#ambient');
const random = (min, max) => min + Math.random() * (max - min);
const palette = ['#d879a0', '#e9a2bc', '#bc527e', '#f1b5ce'];
function addParticles() {
  const fragment = document.createDocumentFragment();
  for (let i = 0; i < 42; i++) {
    const p = document.createElement('span');
    const petal = i >= 30;
    p.className = `particle${petal ? ' petal' : ''}`;
    p.textContent = petal ? '' : ['♡', '♥', '✦', '·'][i % 4];
    p.style.cssText = `--x:${random(1,99)}%;--c:${palette[i % 4]};--s:${random(9,24)}px;--d:${random(15,31)}s;--delay:-${random(0,30)}s;--o:${random(.13,.48)};--drift:${random(-100,100)}px;`;
    fragment.append(p);
  }
  ambient.append(fragment);
}
addParticles();
function burst(target, count = 20) {
  if (reducedMotion.matches) return;
  const r = target.getBoundingClientRect();
  const layer = $('#burst-layer');
  for (let i = 0; i < count; i++) {
    const p = document.createElement('span');
    const angle = (i / count) * Math.PI * 2;
    const dist = random(55, 190);
    p.className = 'burst-piece';
    p.textContent = i % 4 === 0 ? '✧' : i % 2 === 0 ? '♡' : '♥';
    p.style.cssText = `--bx:${r.left+r.width/2}px;--by:${r.top+r.height/2}px;--dx:${Math.cos(angle)*dist}px;--dy:${Math.sin(angle)*dist}px;--r:${random(-120,120)}deg;--bs:${random(12,26)}px;--bc:${palette[i%4]};`;
    layer.append(p);
    p.addEventListener('animationend', () => p.remove(), {once:true});
    setTimeout(() => p.remove(), 1200);
  }
}

// Letter: keep a full screen-reader copy while animating visible text.
const letter = $('#letter-copy');
const accessibleLetter = letter.cloneNode(true);
accessibleLetter.removeAttribute('id');
accessibleLetter.className = 'sr-only';
letter.after(accessibleLetter);
letter.setAttribute('aria-hidden', 'true');
const paragraphs = [...letter.querySelectorAll('p')];
const fullMarkup = paragraphs.map(p => p.innerHTML);
const fullText = paragraphs.map(p => p.innerText || p.textContent);
const skip = $('#skip-typing');
const replay = $('#replay-typing');
const typingStatus = $('#typing-status');
let typingTimer = null;
let letterStarted = false;
let letterFinished = false;
function finishLetter() {
  clearTimeout(typingTimer);
  typingTimer = null;
  paragraphs.forEach((p, i) => { p.innerHTML = fullMarkup[i]; p.hidden = false; p.classList.remove('typing-cursor'); });
  skip.hidden = true; replay.hidden = false;
  typingStatus.textContent = 'Written with all my heart. ♡';
  letterFinished = true;
}
function typeLetter() {
  clearTimeout(typingTimer);
  letterStarted = true; letterFinished = false;
  if (reducedMotion.matches) { finishLetter(); return; }
  paragraphs.forEach(p => { p.textContent = ''; p.hidden = true; p.classList.remove('typing-cursor'); });
  skip.hidden = false; replay.hidden = true;
  typingStatus.textContent = 'A little letter is unfolding…';
  let paragraphIndex = 0, offset = 0;
  function step() {
    const p = paragraphs[paragraphIndex];
    if (!p) { finishLetter(); return; }
    p.hidden = false; p.classList.add('typing-cursor');
    const text = fullText[paragraphIndex];
    const chunk = Math.random() < .22 ? 3 : 2;
    offset = Math.min(text.length, offset + chunk);
    p.textContent = text.slice(0, offset);
    if (offset >= text.length) {
      p.innerHTML = fullMarkup[paragraphIndex]; p.classList.remove('typing-cursor');
      paragraphIndex++; offset = 0;
      typingTimer = setTimeout(step, 170);
    } else {
      const delay = /[.!?]/.test(text[offset-1]) ? 65 : random(10, 20);
      typingTimer = setTimeout(step, delay);
    }
  }
  step();
}
// Reveal every paragraph when skipping, leaving the chapter, or reducing motion.
skip.addEventListener('click', finishLetter);
replay.addEventListener('click', typeLetter);
reducedMotion.addEventListener('change', e => { if (e.matches && letterStarted && !letterFinished) finishLetter(); });

// Chapter navigation: six accessible screens, focus management, browser history.
function showChapter(index, {focus = true, history = true} = {}) {
  if (!Number.isInteger(index) || index < 0 || index >= chapters.length) return;
  if (currentChapter === 1 && index !== 1 && letterStarted && !letterFinished) finishLetter();
  currentChapter = index;
  chapters.forEach((chapter, i) => {
    chapter.hidden = i !== index;
    chapter.classList.remove('entering');
  });
  const chapter = chapters[index];
  chapter.classList.add('entering');
  dots.forEach((dot, i) => i === index ? dot.setAttribute('aria-current','step') : dot.removeAttribute('aria-current'));
  $('#previous').disabled = index === 0;
  $('#next').disabled = index === chapters.length - 1;
  $('#chapter-counter').textContent = `${String(index+1).padStart(2,'0')} / 06 · ${chapterNames[index].toUpperCase()}`;
  document.body.classList.toggle('is-finale', index === 5);
  if (history && location.hash !== `#${chapter.id}`) {
    // pushState is available on a normal web server; fallback supports local files.
    try { window.history.pushState(null, '', `#${chapter.id}`); } catch { location.hash = chapter.id; }
  }
  if (index === 1 && !letterStarted) typeLetter();
  if (focus) { chapter.querySelector('h1,h2').focus({preventScroll:true}); window.scrollTo({top:0,behavior:'instant'}); }
}
$$('[data-go]').forEach(button => button.addEventListener('click', event => {
  event.preventDefault();
  if (button.classList.contains('heart-button')) burst(button, 24);
  showChapter(Number(button.dataset.go));
}));
$('#previous').addEventListener('click', () => showChapter(currentChapter-1));
$('#next').addEventListener('click', () => showChapter(currentChapter+1));
function chapterFromHash() { const index = chapters.findIndex(c => `#${c.id}` === location.hash); return index < 0 ? 0 : index; }
window.addEventListener('popstate', () => showChapter(chapterFromHash(), {history:false}));
window.addEventListener('hashchange', () => { const index = chapterFromHash(); if (index !== currentChapter) showChapter(index,{history:false}); });
showChapter(chapterFromHash(), {focus:false,history:false});

// Exactly one photo; choose a local preview or replace the bundled JPG permanently.
const photo = $('#our-photo');
const photoInput = $('#photo-input');
const photoStatus = $('#photo-status');
const originalPhoto = photo.getAttribute('src');
let photoURL = null;
photoInput.addEventListener('change', () => {
  const file = photoInput.files[0];
  if (!file) return;
  if (!file.type.startsWith('image/')) { photoStatus.textContent = 'Please choose an image file.'; return; }
  if (photoURL) URL.revokeObjectURL(photoURL);
  photoURL = URL.createObjectURL(file);
  photo.src = photoURL;
  photo.alt = 'A photo chosen by James and Julie';
  photoStatus.textContent = 'Your picture is ready! Replace the bundled JPG to make it permanent.';
});
photo.addEventListener('error', () => {
  if (photoURL) { URL.revokeObjectURL(photoURL); photoURL = null; photo.src = originalPhoto; photo.alt = 'Placeholder for James and Julie’s photo'; }
  photoStatus.textContent = 'This image could not be loaded. Choose another picture or check the JPG file.';
});

// Music never starts until the visitor explicitly presses play.
const audio = $('#audio');
const play = $('#play-song');
const playIcon = $('#play-icon');
const seek = $('#seek');
const audioStatus = $('#audio-status');
const musicCard = $('#music-card');
const musicInput = $('#music-input');
const mute = $('#mute-song');
let audioURL = null;
function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  return `${Math.floor(seconds/60)}:${String(Math.floor(seconds%60)).padStart(2,'0')}`;
}
function updateTimeline() {
  const valid = Number.isFinite(audio.duration) && audio.duration > 0;
  seek.disabled = !valid;
  seek.value = valid ? Math.round(audio.currentTime/audio.duration*1000) : 0;
  $('#elapsed').textContent = formatTime(audio.currentTime);
  $('#duration').textContent = formatTime(audio.duration);
  seek.setAttribute('aria-valuetext', `${formatTime(audio.currentTime)} of ${formatTime(audio.duration)}`);
}
function updatePlayer() {
  const playing = !audio.paused && !audio.ended;
  playIcon.textContent = playing ? 'Ⅱ' : '▶';
  play.setAttribute('aria-label', playing ? 'Pause music' : 'Play music');
  musicCard.classList.toggle('is-playing', playing);
}
play.addEventListener('click', async () => {
  if (!audio.paused) { audio.pause(); return; }
  try { await audio.play(); audioStatus.textContent = 'A little music for this moment. ♡'; }
  catch { audioStatus.textContent = 'Could not play this file. Please choose a supported song.'; updatePlayer(); }
});
$('#restart-song').addEventListener('click', () => { if (Number.isFinite(audio.duration)) { audio.currentTime = 0; updateTimeline(); } else { audioStatus.textContent = 'Choose a song first.'; } });
mute.addEventListener('click', () => {
  audio.muted = !audio.muted;
  mute.textContent = audio.muted ? '♫̸' : '♪';
  mute.setAttribute('aria-pressed', String(audio.muted));
  mute.setAttribute('aria-label', audio.muted ? 'Unmute music' : 'Mute music');
  mute.title = audio.muted ? 'Unmute music' : 'Mute music';
});
seek.addEventListener('input', () => { if (Number.isFinite(audio.duration)) audio.currentTime = Number(seek.value)/1000*audio.duration; updateTimeline(); });
['loadedmetadata','durationchange','timeupdate','emptied'].forEach(event => audio.addEventListener(event, updateTimeline));
['play','pause','ended','emptied'].forEach(event => audio.addEventListener(event, updatePlayer));
audio.addEventListener('ended', () => { audioStatus.textContent = 'The song has ended. Play it again anytime.'; });
audio.addEventListener('error', () => { audioStatus.textContent = 'The music file is unavailable. Choose your own song below.'; updatePlayer(); });
musicInput.addEventListener('change', () => {
  const file = musicInput.files[0];
  if (!file) return;
  if (!file.type.startsWith('audio/') && !/\.(mp3|wav|ogg|m4a|aac|flac|opus)$/i.test(file.name)) { audioStatus.textContent = 'Please choose an audio file.'; return; }
  audio.pause();
  if (audioURL) URL.revokeObjectURL(audioURL);
  audioURL = URL.createObjectURL(file); audio.src = audioURL; audio.load();
  $('#track-name').textContent = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g,' ');
  $('#track-detail').textContent = 'Your selected song · ready to play';
  audioStatus.textContent = 'Your song is ready. Press play whenever you like.';
  updatePlayer(); updateTimeline();
});
updatePlayer(); updateTimeline();

// Five independent secret hearts.
const secrets = [
  'Julie, thank you for making these two months feel so special.',
  'I hope your days are filled with the kindness you deserve.',
  'I want to know the little things that make you happy.',
  'Your dreams matter to me, and I hope you keep chasing them.',
  'There is no rush. I am grateful for every day I get to know you.'
];
const discovered = new Set();
$$('.secret-heart').forEach(heart => heart.addEventListener('click', () => {
  const index = Number(heart.dataset.secret);
  discovered.add(index);
  heart.setAttribute('aria-pressed','true');
  $('#secret-message').textContent = secrets[index];
  $('#heart-count').textContent = discovered.size === 5 ? 'All 5 little hearts discovered! ♡' : `${discovered.size} of 5 hearts discovered`;
  burst(heart, 12);
}));

// 100 individually written reasons; edit any line to add real shared memories.
const reasons = [
  'Because getting to know you has been a gift.',
  'Because you are wonderfully your own person.',
  'Because I appreciate the time you share with me.',
  'Because I enjoy discovering what matters to you.',
  'Because your happiness is worth celebrating.',
  'Because every new conversation is a chance to know you better.',
  'Because these two months mean so much to me.',
  'Because I like the thought of making you smile.',
  'Because I admire the life you are building for yourself.',
  'Because being patient with love is worth it.',
  'Because I want to hear about your ordinary days, too.',
  'Because your opinions deserve to be heard.',
  'Because I appreciate your individuality.',
  'Because little moments with you can mean a lot.',
  'Because there is still so much about you to discover.',
  'Because I am grateful for every chance to listen to you.',
  'Because I enjoy learning what makes you laugh.',
  'Because your dreams are important to me.',
  'Because you inspire me to be more thoughtful.',
  'Because you remind me that kindness matters.',
  'Because I want to celebrate your small wins.',
  'Because I want to respect the boundaries you set.',
  'Because I appreciate a connection that can grow naturally.',
  'Because I love the possibility of sharing new experiences.',
  'Because I am glad our paths crossed.',
  'Because you deserve to be appreciated on ordinary days.',
  'Because I hope to make more room for joy in your life.',
  'Because your perspective is yours alone.',
  'Because I want to learn about the things you love.',
  'Because I am grateful for the opportunity to court you.',
  'Because I want my actions to show you genuine care.',
  'Because you inspire me to choose my words carefully.',
  'Because I enjoy having someone special to write to.',
  'Because I hope to share more silly moments with you.',
  'Because you are worth getting to know beyond first impressions.',
  'Because I want to appreciate you without trying to change you.',
  'Because I value the trust we can build over time.',
  'Because I hope you always feel free to speak your mind.',
  'Because you deserve encouragement when things get difficult.',
  'Because I look forward to hearing about your interests.',
  'Because the idea of future memories makes me happy.',
  'Because I want to be considerate of your feelings.',
  'Because I appreciate the chance to learn alongside you.',
  'Because your goals deserve their own space.',
  'Because I hope to understand you a little better every day.',
  'Because I want to be honest with you, even when it is hard.',
  'Because you make me want to put effort into the little things.',
  'Because I love finding new ways to express appreciation.',
  'Because I want to share good news with you.',
  'Because I hope to hear about the things you are proud of.',
  'Because I like the idea of cheering for each other.',
  'Because you deserve a love that feels comfortable, not rushed.',
  'Because I want to remember the details that matter to you.',
  'Because your feelings are always worth taking seriously.',
  'Because I appreciate every opportunity to be kind to you.',
  'Because I hope our conversations bring you joy.',
  'Because you remind me to appreciate the present moment.',
  'Because I want to keep learning how to communicate well.',
  'Because I like imagining the little traditions we could make.',
  'Because your favorite things are worth being curious about.',
  'Because I want you to feel respected in every conversation.',
  'Because I hope we can laugh at life’s small surprises.',
  'Because I appreciate the beauty of taking things slowly.',
  'Because I want to show up with sincerity, not just promises.',
  'Because I hope your days bring you plenty of reasons to smile.',
  'Because I enjoy the thought of discovering new songs together.',
  'Because I hope we can learn from our differences.',
  'Because I want to make meaningful memories rather than perfect ones.',
  'Because your comfort matters more than any grand gesture.',
  'Because I am thankful for each day we have shared so far.',
  'Because I want to support the things you choose for yourself.',
  'Because you inspire me to practice patience.',
  'Because I hope you never feel pressured to be anything but yourself.',
  'Because I want to give you reasons to trust my words.',
  'Because I appreciate the possibility of growing together.',
  'Because I love that a simple message can carry so much meaning.',
  'Because I want to be attentive to the things you tell me.',
  'Because I hope to share more celebrations, big and small.',
  'Because I want to take responsibility when I make mistakes.',
  'Because your peace of mind is important to me.',
  'Because I hope to be someone who encourages your confidence.',
  'Because I like the thought of looking back on happy memories.',
  'Because I want to make room for your own friends and interests.',
  'Because I appreciate the chance to be part of your story.',
  'Because I hope we can be honest about what we need.',
  'Because I want to respect the pace that feels right for us.',
  'Because your uniqueness is something to celebrate.',
  'Because I hope our time together feels easy and genuine.',
  'Because I want to listen as much as I speak.',
  'Because I enjoy planning thoughtful little surprises for you.',
  'Because I want every milestone to be a celebration, not an expectation.',
  'Because I hope you feel valued even on days when nothing special happens.',
  'Because I appreciate the journey, not just the destination.',
  'Because I want to be loyal to the trust we build.',
  'Because I am excited to discover more of your story.',
  'Because I want to keep treating you with tenderness and respect.',
  'Because I am grateful for what these two months have taught me.',
  'Because I hope there are more beautiful beginnings ahead of us.',
  'Because choosing you means appreciating you as you are.',
  'Because you are Julie, and that is a reason all its own. ♡'
];
const reasonsList = $('#reasons-list');
const reasonFragment = document.createDocumentFragment();
reasons.forEach(reason => { const li = document.createElement('li'); li.textContent = reason; reasonFragment.append(li); });
reasonsList.append(reasonFragment);
const dialog = $('#reasons-dialog');
const reasonsButton = $('#open-reasons');
reasonsButton.addEventListener('click', () => { if (!dialog.open) { dialog.showModal(); dialog.scrollTop = 0; $('#close-reasons').focus(); } });
$('#close-reasons').addEventListener('click', () => dialog.close());
$('#done-reasons').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', e => { if (e.target === dialog) { const r = dialog.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close(); } });
dialog.addEventListener('close', () => reasonsButton.focus());
const surpriseButton = $('#surprise-button');
const hiddenNote = $('#hidden-note');
surpriseButton.addEventListener('click', () => {
  hiddenNote.hidden = !hiddenNote.hidden;
  surpriseButton.setAttribute('aria-expanded', String(!hiddenNote.hidden));
  surpriseButton.textContent = hiddenNote.hidden ? 'Open surprise ♡' : 'Close secret note ♡';
  if (!hiddenNote.hidden) burst(surpriseButton, 15);
});
$('#love-button').addEventListener('click', () => {
  const heart = $('#love-bloom');
  heart.classList.remove('blooming'); void heart.offsetWidth; heart.classList.add('blooming');
  burst($('#love-button'), 32);
  $('#love-message').textContent = 'A whole heartful of love, especially for you. ♡';
});
$('#yes-button').addEventListener('click', () => {
  $('#answer-message').textContent = 'Thank you, Julie. Here’s to more little beginnings, one day at a time. ♡';
  burst($('#yes-button'), 32);
});
$('#time-button').addEventListener('click', () => {
  $('#answer-message').textContent = 'Of course. Your feelings and your pace matter to me. ♡';
  burst($('#time-button'), 12);
});
