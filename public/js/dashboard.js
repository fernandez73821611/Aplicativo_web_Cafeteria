import { api, session } from './api.js';

const $ = (selector) => document.querySelector(selector);

function goToLogin() {
  session.clear();
  location.replace('/login.html');
}

// El id del usuario viaja en el campo `sub` del JWT (base64url).
function userIdFrom(token) {
  const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
  return JSON.parse(atob(payload)).sub;
}

function render({ name, position, total }, userId) {
  // Primero en la cola = barra llena.
  const behind = Math.max(total - position, 0);
  const percent = Math.min(100, Math.round(((behind + 1) / total) * 100));

  $('#name').textContent = name;
  $('#position').textContent = `#${position}`;
  $('#total').textContent = total;
  $('#progress').setAttribute('aria-valuenow', percent);
  $('#progress-fill').style.width = `${percent}%`;
  $('#behind').textContent =
    behind === 0
      ? 'Eres la última incorporación a la lista.'
      : `${behind} ${behind === 1 ? 'persona espera' : 'personas esperan'} detrás de ti.`;
  $('#qr').textContent = `QR-${userId}`;

  $('#status').hidden = true;
  $('#content').hidden = false;
}

async function load() {
  const token = session.get();
  if (!token) return goToLogin();
  try {
    render(await api('/me', { token }), userIdFrom(token));
  } catch (err) {
    if (err.status === 401) return goToLogin();
    $('#status').textContent = err.message;
    $('#status').classList.add('is-error');
  }
}

$('#logout').addEventListener('click', goToLogin);
load();
