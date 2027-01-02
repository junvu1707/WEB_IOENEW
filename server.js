import crypto from 'crypto';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const PUBLIC_DIR = path.join(__dirname, 'app', 'src', 'main', 'assets', 'www');

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CODE_PATTERN = /^[A-Z0-9_-]{3,24}$/;
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

const parentAccounts = new Map();
const activeSessions = new Map();

function getAllowedActivationCodes() {
  const fromEnv = (process.env.VIP_ACTIVATION_CODES || '')
    .split(',')
    .map(c => c.trim().toUpperCase())
    .filter(c => CODE_PATTERN.test(c));
  return fromEnv.length ? new Set(fromEnv) : new Set(['OLY2025', 'OLY2026', 'VIP49K', 'VIP99K']);
}

function hashPassword(password, salt) {
  return crypto.scryptSync(password, salt, 64);
}

function verifyPassword(password, salt, expectedHash) {
  const derived = hashPassword(password, salt);
  if (derived.length !== expectedHash.length) return false;
  return crypto.timingSafeEqual(derived, expectedHash);
}

function getBearerToken(req) {
  const authHeader = req.get('authorization') || '';
  if (!authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  return token.length >= 32 ? token : null;
}

function createServer() {
  const app = express();
  app.use(express.json({ limit: '16kb' }));

  app.get('/firebase-applet-config.json', (_req, res) => {
    res.sendFile(path.join(__dirname, 'firebase-applet-config.json'));
  });

  app.post('/api/auth/login', (req, res) => {
    const rawCode = String(req.body?.activationCode || '').trim().toUpperCase();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    if (!CODE_PATTERN.test(rawCode)) {
      return res.status(400).json({ error: 'Mã kích hoạt không hợp lệ.' });
    }
    if (!EMAIL_PATTERN.test(email) || email.length > 160) {
      return res.status(400).json({ error: 'Email phụ huynh không hợp lệ.' });
    }
    if (password.length < 6 || password.length > 72) {
      return res.status(400).json({ error: 'Mật khẩu phải từ 6 đến 72 ký tự.' });
    }

    const allowedCodes = getAllowedActivationCodes();
    if (!allowedCodes.has(rawCode)) {
      return res.status(401).json({
        error: 'Mã kích hoạt chưa đúng hoặc chưa được cấp. Nếu chưa có mã, vui lòng chọn Đăng ký VIP.'
      });
    }

    const existing = parentAccounts.get(email);
    if (existing) {
      if (!verifyPassword(password, existing.salt, existing.hash)) {
        return res.status(401).json({ error: 'Mật khẩu email phụ huynh chưa chính xác.' });
      }
      existing.activationCode = rawCode;
    } else {
      const salt = crypto.randomBytes(16).toString('hex');
      const hash = hashPassword(password, salt);
      parentAccounts.set(email, { email, salt, hash, activationCode: rawCode });
    }

    const token = crypto.randomBytes(32).toString('hex');
    const session = {
      email,
      activationCode: rawCode,
      vipUnlocked: true,
      expiresAt: Date.now() + SESSION_TTL_MS
    };
    activeSessions.set(token, session);

    return res.json({
      token,
      user: {
        email: session.email,
        activationCode: session.activationCode,
        vipUnlocked: true
      }
    });
  });

  app.get('/api/auth/session', (req, res) => {
    const token = getBearerToken(req);
    if (!token) return res.status(401).json({ error: 'Chưa đăng nhập.' });
    const session = activeSessions.get(token);
    if (!session || session.expiresAt < Date.now()) {
      activeSessions.delete(token);
      return res.status(401).json({ error: 'Phiên đăng nhập đã hết hạn.' });
    }
    return res.json({
      user: {
        email: session.email,
        activationCode: session.activationCode,
        vipUnlocked: session.vipUnlocked
      }
    });
  });

  app.post('/api/auth/logout', (req, res) => {
    const token = getBearerToken(req);
    if (token) activeSessions.delete(token);
    return res.json({ ok: true });
  });

  app.use(express.static(PUBLIC_DIR));
  app.use((_req, res) => {
    res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
  });
  return app;
}

const app = createServer();
app.listen(PORT, HOST, () => {
  console.log(`Server listening on http://${HOST}:${PORT}`);
});
