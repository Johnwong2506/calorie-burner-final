import { getCurrentUser, logoutUser, getSavedExercises, getSavedMeals } from '../utils/storage.js';

function currentPage() { return window.location.pathname.split('/').pop() || 'index.html'; }
function active(page) { return currentPage() === page ? 'active' : ''; }

const audioSrc = 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3';
let bgAudio = null;

function themeIcon(mode) {
  return mode === 'dark' ? '🌙' : '☀️';
}

function initTheme() {
  const saved = localStorage.getItem('theme') || 'light';
  document.body.classList.toggle('dark', saved === 'dark');
  return saved;
}

function setTheme(mode) {
  document.body.classList.toggle('dark', mode === 'dark');
  localStorage.setItem('theme', mode);
  const btn = document.getElementById('themeToggle');
  if (btn) {
    btn.innerHTML = themeIcon(mode);
    btn.title = mode === 'dark' ? 'Dark mode' : 'Light mode';
  }
}

function initAudioState() {
  const setting = localStorage.getItem('audioOn') === 'true';
  bgAudio = new Audio(audioSrc);
  bgAudio.loop = true;
  const btn = document.getElementById('audioToggle');
  if (!btn) return setting;
  btn.innerHTML = setting ? '🔊' : '🔇';
  btn.title = setting ? 'Audio: On' : 'Audio: Off';
  return setting;
}

function setAudio(enabled) {
  localStorage.setItem('audioOn', enabled);
  const btn = document.getElementById('audioToggle');
  if (btn) {
    btn.innerHTML = enabled ? '🔊' : '🔇';
    btn.title = enabled ? 'Audio: On' : 'Audio: Off';
  }
  if (enabled) {
    bgAudio?.play().catch(() => {
      console.warn('Autoplay blocked, user interaction required.');
    });
  } else {
    bgAudio?.pause();
  }
}

let chatKnowledge = [];
let chatKnowledgeLoaded = false;

function normalizeText(value) {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/đ/g, 'd')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseTrainingData(source) {
  return source
    .split(/\r?\n\s*\r?\n/)
    .map(block => block.trim().split(/\r?\n/).map(line => line.trim()).filter(Boolean))
    .filter(lines => lines.length >= 2)
    .map(lines => ({
      question: lines[0],
      answer: lines.slice(1).join(' '),
      normalizedQuestion: normalizeText(lines[0])
    }));
}

async function loadChatKnowledge() {
  if (chatKnowledgeLoaded) return;
  try {
    const modelUrl = new URL('../../css/trainingmodel.txt', import.meta.url).href;
    const response = await fetch(modelUrl);
    if (!response.ok) throw new Error(`Unable to fetch chat model: ${response.status}`);
    const text = await response.text();
    chatKnowledge = parseTrainingData(text);
  } catch (error) {
    console.warn('Chat model load failed:', error);
    chatKnowledge = [];
  } finally {
    chatKnowledgeLoaded = true;
  }
}

function findChatAnswer(message) {
  const query = normalizeText(message);
  if (!query || !chatKnowledge.length) return null;

  let best = { score: 0, answer: null };
  const words = query.split(' ').filter(Boolean);

  for (const item of chatKnowledge) {
    if (item.normalizedQuestion === query) return item.answer;
    if (item.normalizedQuestion.includes(query) || query.includes(item.normalizedQuestion)) {
      return item.answer;
    }

    let score = 0;
    for (const word of words) {
      if (item.normalizedQuestion.includes(word)) score += 1;
    }

    if (score > best.score) {
      best = { score, answer: item.answer };
    }
  }

  if (best.score >= Math.max(1, Math.floor(words.length / 2))) {
    return best.answer;
  }

  return null;
}

function initChatWidget() {
  if (document.getElementById('chatWidget')) return;
  const widget = document.createElement('div');
  widget.id = 'chatWidget';
  widget.innerHTML = `
    <div id="chatWidgetHeader">
      <h4>Support Chat</h4>
      <button id="closeChatBtn">✕</button>
    </div>
    <div id="chatMessages"></div>
    <div id="chatInputGroup">
      <input id="chatInput" placeholder="Nhập câu hỏi..." />
      <button id="chatSendBtn">Gửi</button>
    </div>
  `;
  document.body.appendChild(widget);

  const chatMessages = widget.querySelector('#chatMessages');
  const chatInput = widget.querySelector('#chatInput');
  const chatSendBtn = widget.querySelector('#chatSendBtn');
  const closeChatBtn = widget.querySelector('#closeChatBtn');

  function appendMsg(message, isUser = false) {
    const msg = document.createElement('div');
    msg.className = `chat-msg ${isUser ? 'user' : 'bot'}`;
    msg.textContent = message;
    chatMessages.appendChild(msg);
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  closeChatBtn.addEventListener('click', () => widget.classList.remove('active'));
  chatSendBtn.addEventListener('click', async () => {
    const text = chatInput.value.trim();
    if (!text) return;
    appendMsg(text, true);
    chatInput.value = '';
    appendMsg('Đang xử lý yêu cầu của bạn...', false);
    if (!chatKnowledgeLoaded) await loadChatKnowledge();
    const answer = findChatAnswer(text) || 'Xin lỗi, tôi chưa có câu trả lời chính xác cho câu hỏi này. Vui lòng thử hỏi lại bằng cách khác.';
    setTimeout(() => appendMsg(answer), 700);
  });
}

export function renderHeader() {
  const host = document.getElementById('siteHeader');
  if (!host) return;
  const user = getCurrentUser();
  const savedCount = getSavedExercises().length + getSavedMeals().length;

  host.innerHTML = `
    <div class="site-header">
      <div class="container navbar">
        <a href="./index.html" class="logo"><span class="logo-mark"><img src="./assets/logo-bicep.svg" alt="Calorie Burner Logo" /></span>CALORIE BURNER</a>
        <nav class="nav-links">
          <a class="nav-link ${active('index.html')}" href="./index.html">Home</a>
          <a class="nav-link ${active('exercises.html')}" href="./exercises.html">Workouts</a>
          <a class="nav-link ${active('routine.html')}" href="./routine.html">Schedule</a>
          <a class="nav-link ${active('meals.html')}" href="./meals.html">Meals</a>
          <a class="nav-link nav-badge ${active('saved.html')}" href="./saved.html">Saved<span id="savedBadge" class="badge">${savedCount}</span></a>
        </nav>
        <div class="nav-actions">
          <button id="themeToggle" class="theme-toggle">${themeIcon(initTheme())}</button>
          ${user ? `<span class="user-chip">${user.name}</span><button id="logoutBtn" class="btn btn-secondary">Log Out</button>` : `<a class="btn btn-secondary" href="./login.html">Log In</a><a class="btn btn-primary" href="./register.html">Sign Up</a>`}
        </div>
      </div>
    </div>`;

  let audioFloatBtn = document.getElementById('audioToggle');
  if (!audioFloatBtn) {
    audioFloatBtn = document.createElement('button');
    audioFloatBtn.id = 'audioToggle';
    audioFloatBtn.className = 'audio-toggle audio-float';
    audioFloatBtn.setAttribute('aria-label', 'Toggle audio');
    document.body.appendChild(audioFloatBtn);
  } else {
    audioFloatBtn.className = 'audio-toggle audio-float';
  }

  let chatFloatBtn = document.getElementById('chatToggle');
  if (!chatFloatBtn) {
    chatFloatBtn = document.createElement('button');
    chatFloatBtn.id = 'chatToggle';
    chatFloatBtn.className = 'chat-toggle chat-float';
    chatFloatBtn.type = 'button';
    chatFloatBtn.innerHTML = '💬';
    chatFloatBtn.title = 'Open chat';
    document.body.appendChild(chatFloatBtn);
  } else {
    chatFloatBtn.className = 'chat-toggle chat-float';
  }

  document.getElementById('logoutBtn')?.addEventListener('click', () => { logoutUser(); window.location.href = './login.html'; });
  initChatWidget();
  loadChatKnowledge();
  const installedAudio = initAudioState();
  setAudio(installedAudio);

  document.getElementById('themeToggle')?.addEventListener('click', () => {
    const next = document.body.classList.contains('dark') ? 'light' : 'dark';
    setTheme(next);
  });

  document.getElementById('audioToggle')?.addEventListener('click', () => {
    const enabled = localStorage.getItem('audioOn') !== 'true';
    setAudio(enabled);
  });

  document.getElementById('chatToggle')?.addEventListener('click', () => {
    const widget = document.getElementById('chatWidget');
    if (widget) widget.classList.toggle('active');
  });
}

export function refreshHeaderBadges() {
  const cartBadge = document.getElementById('cartBadge');
  const savedBadge = document.getElementById('savedBadge');
  if (cartBadge) cartBadge.textContent = getCartCount();
  if (savedBadge) savedBadge.textContent = getSavedExercises().length + getSavedMeals().length;
}
