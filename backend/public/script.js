
// Page navigation
const pages = ['enterPage', 'optionsPage', 'authSection', 'forgotSection'];

function showPage(pageId) {
  pages.forEach(id => document.getElementById(id).classList.remove('active'));
  document.getElementById(pageId).classList.add('active');
}

document.getElementById('enterBtn').addEventListener('click', () => {
  showPage('optionsPage');
});

document.getElementById('backBtn').addEventListener('click', () => {
  showPage('optionsPage');
});

document.getElementById('backToOptionsBtn').addEventListener('click', () => {
  showPage('optionsPage');
});

let currentMethod = '';
let selectedPoints = [];

document.querySelectorAll('.optionBtn').forEach(btn => {
  btn.addEventListener('click', () => {
    currentMethod = btn.dataset.method;
    document.getElementById('methodTitle').textContent =
      `Authenticate with ${currentMethod.charAt(0).toUpperCase() + currentMethod.slice(1)}`;

    setupMethod(currentMethod);
    showPage('authSection');
  });
});

// Authentication method setup
function setupMethod(method) {
  const canvas = document.getElementById('passwordCanvas');
  const video = document.getElementById('gestureVideo');
  const emojiGrid = document.getElementById('emojiGrid');
  const instructions = document.getElementById('instructions');

  canvas.style.display = 'none';
  video.style.display = 'none';
  emojiGrid.style.display = 'none';

  selectedPoints = [];

  if (method === 'images') {
    canvas.style.display = 'block';
    instructions.textContent = 'Click exactly 3 points on the image.';
    loadSingleImage();
  } else if (method === 'gestures') {
    video.style.display = 'block';
    instructions.textContent = 'Gesture authentication is not implemented yet.';
  } else if (method === 'pattern') {
    canvas.style.display = 'block';
    instructions.textContent = 'Pattern authentication is not implemented yet.';
  } else if (method === 'emojis') {
    emojiGrid.style.display = 'block';
    instructions.textContent = 'Emoji authentication is not implemented yet.';
    loadEmojiGrid();
  }
}

// Image authentication
function loadSingleImage() {
  const canvas = document.getElementById('passwordCanvas');
  const ctx = canvas.getContext('2d');
  const img = new Image();

  img.onload = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  };

  img.onerror = () => {
    document.getElementById('message').textContent =
      'Unable to load image. Check your internet connection.';
  };

  img.src = 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=400&h=400&fit=crop';

  canvas.onclick = (e) => {
    if (selectedPoints.length >= 3) return;

    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) * canvas.width / rect.width;
    const y = (e.clientY - rect.top) * canvas.height / rect.height;

    selectedPoints.push({ x, y });

    ctx.fillStyle = 'red';
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, 2 * Math.PI);
    ctx.fill();
  };
}

// Emoji grid
function loadEmojiGrid() {
  const emojiGrid = document.getElementById('emojiGrid');
  emojiGrid.innerHTML = '';

  const emojis = ['😀', '😎', '🚀', '🌟', '🍎', '🎉', '🔥', '💡', '🌈'];

  emojis.forEach((emoji, index) => {
    const div = document.createElement('div');
    div.className = 'emoji';
    div.textContent = emoji;

    div.addEventListener('click', () => {
      if (selectedPoints.length >= 3) return;
      selectedPoints.push(index);
      div.classList.add('selected');
    });

    emojiGrid.appendChild(div);
  });
}

// Image password setup
async function setupImagePassword() {
  if (selectedPoints.length !== 3) {
    document.getElementById('message').textContent =
      'Please select exactly 3 points.';
    return;
  }

  try {
    const res = await fetch('/api/setup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        click_points: {
          selected_image_index: 0,
          points: selectedPoints
        }
      })
    });

    const data = await res.json();
    document.getElementById('message').textContent =
      data.message || data.error;
  } catch (error) {
    document.getElementById('message').textContent = error.message;
  }
}

// Login
document.getElementById('loginBtn').addEventListener('click', async (e) => {
  e.preventDefault();

  if (currentMethod !== 'images') {
    document.getElementById('message').textContent =
      'Only image authentication is currently connected.';
    return;
  }

  if (selectedPoints.length !== 3) {
    document.getElementById('message').textContent =
      'Please select exactly 3 points.';
    return;
  }

  try {
    const res = await fetch('/api/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        click_points: {
          selected_image_index: 0,
          points: selectedPoints
        }
      })
    });

    const data = await res.json();
    document.getElementById('message').textContent =
      data.message || data.error;
  } catch (error) {
    document.getElementById('message').textContent = error.message;
  }
});

// Forgot password navigation
document.getElementById('forgotLink').addEventListener('click', (e) => {
  e.preventDefault();
  showPage('forgotSection');
});

// OTP
document.getElementById('sendOtpBtn').addEventListener('click', async (e) => {
  e.preventDefault();

  const mobile = document.getElementById('forgotMobile').value;

  try {
    const res = await fetch('/auth/forgot', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mobile })
    });

    const data = await res.json();
    document.getElementById('forgotMessage').textContent =
      data.message || data.error;

    if (res.ok) {
      document.getElementById('otpGroup').style.display = 'block';
      document.getElementById('verifyOtpBtn').style.display = 'block';
    }
  } catch (error) {
    document.getElementById('forgotMessage').textContent = error.message;
  }
});

document.getElementById('verifyOtpBtn').addEventListener('click', async (e) => {
  e.preventDefault();

  const mobile = document.getElementById('forgotMobile').value;
  const otp = document.getElementById('otpInput').value;

  try {
    const res = await fetch('/auth/verify-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mobile, otp })
    });

    const data = await res.json();
    document.getElementById('forgotMessage').textContent =
      data.message || data.error;
  } catch (error) {
    document.getElementById('forgotMessage').textContent = error.message;
  }
});
