import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-app.js';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut
} from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-auth.js';
import {
  getFirestore,
  doc,
  collection,
  query,
  where,
  limit,
  getDoc,
  getDocFromServer,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  serverTimestamp
} from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js';

const BOOTSTRAPPED_ADMIN_EMAIL = 'junvu1707@gmail.com';
const ID_PATTERN = /^[a-zA-Z0-9_-]{1,128}$/;
const SESSION_CODE_PATTERN = /^[A-Z0-9_-]{3,24}$/;

const OperationType = Object.freeze({
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write'
});

const DEFAULT_CERTIFICATE_TEMPLATE = Object.freeze({
  templateStyle: 'classic-gold',
  orgTitle: 'BAN TỔ CHỨC ĐẤU TRƯỜNG TIẾNG ANH OLYKIDS',
  certHeading: 'GIẤY KHEN DANH DỰ',
  motto: 'Ghi nhận thành tích xuất sắc và tinh thần chinh phục Tiếng Anh năng động',
  signerTitle: 'TRƯỞNG BAN TỔ CHỨC',
  signerName: 'Hội Đồng Học Thuật OlyKids'
});

class FirebaseService {
  constructor() {
    this.app = null;
    this.auth = null;
    this.db = null;
    this.googleProvider = new GoogleAuthProvider();
    this.ready = false;
    this.authReady = false;
    this.user = null;
    this.profile = null;
    this.isAdmin = false;
    this.parentSession = null;
    this.parentToken = null;
    this.listeners = new Set();
    this.unsubscribeProfile = null;
    this.certificateTemplate = { ...DEFAULT_CERTIFICATE_TEMPLATE };
    this.initPromise = this.init();
  }

  handleFirestoreError(error, operationType, path) {
    const currentUser = this.auth?.currentUser;
    const errInfo = {
      error: error instanceof Error ? error.message : String(error),
      authInfo: {
        userId: currentUser?.uid || null,
        email: currentUser?.email || null,
        emailVerified: currentUser?.emailVerified ?? null,
        isAnonymous: currentUser?.isAnonymous ?? null,
        tenantId: currentUser?.tenantId || null,
        providerInfo: (currentUser?.providerData || []).map(p => ({
          providerId: p.providerId,
          email: p.email
        }))
      },
      operationType,
      path
    };
    console.error('Firestore Error: ', JSON.stringify(errInfo));
    throw new Error(JSON.stringify(errInfo));
  }

  async init() {
    try {
      const res = await fetch('/firebase-applet-config.json');
      if (!res.ok) throw new Error('Không tải được cấu hình Firebase');
      const cfg = await res.json();
      this.app = initializeApp(cfg);
      this.auth = getAuth(this.app);
      this.db = getFirestore(this.app, cfg.firestoreDatabaseId);
      this.ready = true;

      this.testConnection();
      this.loadCertificateTemplate().catch(() => {});

      onAuthStateChanged(this.auth, async (user) => {
        await this.handleAuthChange(user);
      });
    } catch (err) {
      console.error('Firebase init failed:', err);
      this.authReady = true;
      this.emitState();
    }
  }

  async testConnection() {
    try {
      await getDocFromServer(doc(this.db, 'test', 'connection'));
    } catch (error) {
      if (error instanceof Error && error.message.includes('the client is offline')) {
        console.error('Please check your Firebase configuration.');
      }
    }
  }

  onStateChange(cb) {
    this.listeners.add(cb);
    cb(this.getState());
    return () => this.listeners.delete(cb);
  }

  getState() {
    return {
      ready: this.ready,
      authReady: this.authReady,
      user: this.user,
      parentSession: this.parentSession,
      profile: this.profile,
      isAdmin: this.isAdmin,
      isLocked: Boolean(this.profile?.isLocked && !this.isAdmin),
      lockReason: this.profile?.lockReason || '',
      certificateTemplate: this.certificateTemplate
    };
  }

  emitState() {
    const state = this.getState();
    this.listeners.forEach(cb => {
      try { cb(state); } catch (e) { console.error(e); }
    });
  }

  async handleAuthChange(user) {
    if (this.unsubscribeProfile) {
      this.unsubscribeProfile();
      this.unsubscribeProfile = null;
    }

    this.user = user || null;
    this.profile = null;
    this.isAdmin = false;

    if (!user) {
      this.authReady = true;
      this.emitState();
      return;
    }

    try {
      this.isAdmin = await this.checkIsAdmin(user);
      await this.ensureUserProfile(user);
      this.subscribeOwnProfile(user.uid);
    } catch (err) {
      console.error('Auth sync error:', err);
    } finally {
      this.authReady = true;
      this.emitState();
    }
  }

  async checkIsAdmin(user) {
    if (!user || !user.emailVerified) return false;
    if (user.email === BOOTSTRAPPED_ADMIN_EMAIL) return true;
    if (!ID_PATTERN.test(user.uid)) return false;

    const path = `admins/${user.uid}`;
    try {
      const snap = await getDoc(doc(this.db, 'admins', user.uid));
      return snap.exists();
    } catch (err) {
      this.handleFirestoreError(err, OperationType.GET, path);
    }
  }

  async ensureUserProfile(user) {
    if (!ID_PATTERN.test(user.uid)) return;
    const path = `users/${user.uid}`;
    const ref = doc(this.db, 'users', user.uid);
    let snap;
    try {
      snap = await getDoc(ref);
    } catch (err) {
      this.handleFirestoreError(err, OperationType.GET, path);
    }

    if (snap && snap.exists()) {
      this.profile = { id: snap.id, ...snap.data() };
      return;
    }

    const fallbackName = (user.displayName || user.email?.split('@')[0] || 'HOC SINH')
      .trim()
      .slice(0, 60) || 'HOC SINH';
    const localGrade = typeof window.storage !== 'undefined' ? window.storage.getGrade() : 5;
    const localStars = typeof window.storage !== 'undefined' ? window.storage.getStars() : 240;
    const localCoins = typeof window.storage !== 'undefined' ? window.storage.getCoins() : 1500;

    const payload = {
      uid: user.uid,
      displayName: fallbackName,
      email: String(user.email || 'unknown@olykids.local').slice(0, 160),
      role: this.isAdmin ? 'admin' : 'student',
      grade: Math.min(12, Math.max(1, parseInt(localGrade, 10) || 5)),
      stars: Math.min(1000000, Math.max(0, parseInt(localStars, 10) || 0)),
      coins: Math.min(10000000, Math.max(0, parseInt(localCoins, 10) || 0)),
      isLocked: false,
      lockReason: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };

    try {
      await setDoc(ref, payload);
      this.profile = { id: user.uid, ...payload };
    } catch (err) {
      this.handleFirestoreError(err, OperationType.CREATE, path);
    }
  }

  subscribeOwnProfile(uid) {
    const path = `users/${uid}`;
    this.unsubscribeProfile = onSnapshot(
      doc(this.db, 'users', uid),
      (snap) => {
        if (snap.exists()) {
          this.profile = { id: snap.id, ...snap.data() };
          this.emitState();
        }
      },
      (error) => {
        this.handleFirestoreError(error, OperationType.GET, path);
      }
    );
  }

  async signInWithGoogle() {
    await this.initPromise;
    if (!this.auth) throw new Error('Firebase chưa sẵn sàng.');
    return signInWithPopup(this.auth, this.googleProvider);
  }

  async signOutUser() {
    await this.initPromise;
    if (this.parentToken) {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${this.parentToken}` }
      }).catch(() => {});
      this.parentToken = null;
      this.parentSession = null;
    }
    if (this.auth?.currentUser) {
      await signOut(this.auth);
    }
    this.emitState();
  }

  async loginWithActivationCode({ activationCode, email, password }) {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ activationCode, email, password })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || 'Đăng nhập chưa thành công.');
    }
    this.parentToken = data.token;
    this.parentSession = data.user;
    this.emitState();
    return data.user;
  }

  async submitVipRegistration({ phone, email, packageId }) {
    await this.initPromise;
    if (!this.db) throw new Error('Hệ thống dữ liệu chưa sẵn sàng.');

    const packages = {
      vip_1y_1class: { label: 'Gói 49k · 1 năm · 1 lớp', priceVnd: 49000 },
      vip_3y_1grade: { label: 'Gói 99k · 3 năm · 1 khối lớp', priceVnd: 99000 }
    };
    const pkg = packages[packageId];
    if (!pkg) throw new Error('Vui lòng chọn gói VIP hợp lệ.');

    const cleanPhone = String(phone || '').trim().slice(0, 20);
    const cleanEmail = String(email || '').trim().toLowerCase().slice(0, 160);
    if (!/^[0-9.+\-\s]{9,20}$/.test(cleanPhone)) {
      throw new Error('Số điện thoại phải từ 9–20 ký tự số hợp lệ.');
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      throw new Error('Vui lòng nhập địa chỉ email hợp lệ.');
    }

    const regId = `vip_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
    const path = `vipRegistrations/${regId}`;
    const payload = {
      phone: cleanPhone,
      email: cleanEmail,
      packageId,
      packageLabel: pkg.label,
      priceVnd: pkg.priceVnd,
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };

    try {
      await setDoc(doc(this.db, 'vipRegistrations', regId), payload);
      return { id: regId, ...payload };
    } catch (err) {
      this.handleFirestoreError(err, OperationType.CREATE, path);
    }
  }

  async listVipRegistrations() {
    await this.initPromise;
    if (!this.isAdmin) throw new Error('Bạn không có quyền quản trị.');
    const path = 'vipRegistrations';
    try {
      const snap = await getDocs(query(collection(this.db, path), limit(50)));
      return snap.docs.map(d => ({ id: d.id, ...d.data() }));
    } catch (err) {
      this.handleFirestoreError(err, OperationType.LIST, path);
    }
  }

  async syncStudentProgress({ displayName, grade, stars, coins }) {
    if (!this.db || !this.user || !this.profile || this.profile.isLocked) return;
    const uid = this.user.uid;
    const path = `users/${uid}`;
    const safeName = String(displayName || this.profile.displayName || 'HOC SINH').trim().slice(0, 60) || 'HOC SINH';
    const safeGrade = Math.min(12, Math.max(1, parseInt(grade, 10) || 5));
    const safeStars = Math.min(1000000, Math.max(0, parseInt(stars, 10) || 0));
    const safeCoins = Math.min(10000000, Math.max(0, parseInt(coins, 10) || 0));

    try {
      await updateDoc(doc(this.db, 'users', uid), {
        displayName: safeName,
        grade: safeGrade,
        stars: safeStars,
        coins: safeCoins,
        updatedAt: serverTimestamp()
      });
    } catch (err) {
      this.handleFirestoreError(err, OperationType.UPDATE, path);
    }
  }

  async listUsers() {
    await this.initPromise;
    if (!this.isAdmin) throw new Error('Bạn không có quyền quản trị.');
    const path = 'users';
    try {
      const snap = await getDocs(query(collection(this.db, path), limit(50)));
      return snap.docs.map(d => ({ id: d.id, ...d.data() }));
    } catch (err) {
      this.handleFirestoreError(err, OperationType.LIST, path);
    }
  }

  async createManagedStudent({ displayName, email, grade }) {
    await this.initPromise;
    if (!this.isAdmin) throw new Error('Bạn không có quyền quản trị.');

    const cleanName = String(displayName || '').trim().slice(0, 60);
    const cleanEmail = String(email || '').trim().toLowerCase().slice(0, 160);
    const cleanGrade = Math.min(12, Math.max(1, parseInt(grade, 10) || 5));
    if (!cleanName || cleanEmail.length < 3 || !cleanEmail.includes('@')) {
      throw new Error('Vui lòng nhập đầy đủ họ tên và email hợp lệ.');
    }

    const uid = `stu_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const path = `users/${uid}`;
    const payload = {
      uid,
      displayName: cleanName,
      email: cleanEmail,
      role: 'student',
      grade: cleanGrade,
      stars: 0,
      coins: 500,
      isLocked: false,
      lockReason: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };

    try {
      await setDoc(doc(this.db, 'users', uid), payload);
      return { id: uid, ...payload };
    } catch (err) {
      this.handleFirestoreError(err, OperationType.CREATE, path);
    }
  }

  async toggleUserLock(userId, isLocked, lockReason = '') {
    await this.initPromise;
    if (!this.isAdmin) throw new Error('Bạn không có quyền quản trị.');
    if (!ID_PATTERN.test(userId)) throw new Error('Mã tài khoản không hợp lệ.');

    const path = `users/${userId}`;
    const safeReason = isLocked ? String(lockReason || 'Tạm khóa bởi Quản trị viên').trim().slice(0, 200) : '';
    try {
      await updateDoc(doc(this.db, 'users', userId), {
        isLocked: Boolean(isLocked),
        lockReason: safeReason,
        updatedAt: serverTimestamp()
      });
    } catch (err) {
      this.handleFirestoreError(err, OperationType.UPDATE, path);
    }
  }

  async deleteManagedUser(userId) {
    await this.initPromise;
    if (!this.isAdmin) throw new Error('Bạn không có quyền quản trị.');
    if (!ID_PATTERN.test(userId) || userId === this.user?.uid) {
      throw new Error('Không thể xóa tài khoản này.');
    }
    const path = `users/${userId}`;
    try {
      await deleteDoc(doc(this.db, 'users', userId));
    } catch (err) {
      this.handleFirestoreError(err, OperationType.DELETE, path);
    }
  }

  async listExamSessions(adminMode = false) {
    await this.initPromise;
    if (!this.db) return [];
    const path = 'examSessions';
    try {
      const q = adminMode && this.isAdmin
        ? query(collection(this.db, path), limit(50))
        : query(collection(this.db, path), where('isActive', '==', true), limit(30));
      const snap = await getDocs(q);
      return snap.docs.map(d => ({ id: d.id, ...d.data() }));
    } catch (err) {
      this.handleFirestoreError(err, OperationType.LIST, path);
    }
  }

  async getExamSessionByCode(rawCode) {
    await this.initPromise;
    const code = String(rawCode || '').trim().toUpperCase();
    if (!SESSION_CODE_PATTERN.test(code)) return null;
    const path = `examSessions/${code}`;
    try {
      const snap = await getDoc(doc(this.db, 'examSessions', code));
      if (!snap.exists()) return null;
      return { id: snap.id, ...snap.data() };
    } catch (err) {
      this.handleFirestoreError(err, OperationType.GET, path);
    }
  }

  async saveExamSession(input, isEdit = false) {
    await this.initPromise;
    if (!this.isAdmin || !this.user) throw new Error('Bạn không có quyền quản trị.');

    const code = String(input.code || '').trim().toUpperCase();
    if (!SESSION_CODE_PATTERN.test(code)) {
      throw new Error('Mã ca thi phải từ 3–24 ký tự (chữ hoa, số, gạch ngang hoặc gạch dưới).');
    }
    const title = String(input.title || '').trim().slice(0, 100);
    if (title.length < 2) throw new Error('Tên ca thi phải có ít nhất 2 ký tự.');

    const grade = Math.min(12, Math.max(1, parseInt(input.grade, 10) || 5));
    const round = Math.min(20, Math.max(1, parseInt(input.round, 10) || 1));
    const questionCount = Math.min(100, Math.max(10, parseInt(input.questionCount, 10) || 30));
    const durationMinutes = Math.min(120, Math.max(5, parseInt(input.durationMinutes, 10) || 30));
    const startTime = String(input.startTime || '').trim().slice(0, 32);
    const endTime = String(input.endTime || '').trim().slice(0, 32);
    if (startTime.length < 10 || endTime.length < 10) {
      throw new Error('Vui lòng chọn đầy đủ thời gian bắt đầu và kết thúc.');
    }
    if (new Date(endTime).getTime() <= new Date(startTime).getTime()) {
      throw new Error('Thời gian kết thúc phải sau thời gian bắt đầu.');
    }

    const path = `examSessions/${code}`;
    const ref = doc(this.db, 'examSessions', code);

    if (isEdit) {
      try {
        await updateDoc(ref, {
          title,
          grade,
          round,
          questionCount,
          durationMinutes,
          startTime,
          endTime,
          isActive: Boolean(input.isActive),
          updatedAt: serverTimestamp()
        });
      } catch (err) {
        this.handleFirestoreError(err, OperationType.UPDATE, path);
      }
      return;
    }

    const payload = {
      code,
      title,
      grade,
      round,
      questionCount,
      durationMinutes,
      startTime,
      endTime,
      isActive: Boolean(input.isActive),
      createdBy: this.user.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };

    try {
      await setDoc(ref, payload);
    } catch (err) {
      this.handleFirestoreError(err, OperationType.CREATE, path);
    }
  }

  async toggleExamSessionActive(code, isActive) {
    await this.initPromise;
    if (!this.isAdmin) throw new Error('Bạn không có quyền quản trị.');
    const normalized = String(code || '').trim().toUpperCase();
    if (!SESSION_CODE_PATTERN.test(normalized)) throw new Error('Mã ca thi không hợp lệ.');

    const path = `examSessions/${normalized}`;
    try {
      await updateDoc(doc(this.db, 'examSessions', normalized), {
        isActive: Boolean(isActive),
        updatedAt: serverTimestamp()
      });
    } catch (err) {
      this.handleFirestoreError(err, OperationType.UPDATE, path);
    }
  }

  async deleteExamSession(code) {
    await this.initPromise;
    if (!this.isAdmin) throw new Error('Bạn không có quyền quản trị.');
    const normalized = String(code || '').trim().toUpperCase();
    if (!SESSION_CODE_PATTERN.test(normalized)) throw new Error('Mã ca thi không hợp lệ.');

    const path = `examSessions/${normalized}`;
    try {
      await deleteDoc(doc(this.db, 'examSessions', normalized));
    } catch (err) {
      this.handleFirestoreError(err, OperationType.DELETE, path);
    }
  }

  async loadCertificateTemplate() {
    await this.initPromise;
    if (!this.db) return this.certificateTemplate;
    const path = 'settings/certificate';
    try {
      const snap = await getDoc(doc(this.db, 'settings', 'certificate'));
      if (snap.exists()) {
        this.certificateTemplate = { ...DEFAULT_CERTIFICATE_TEMPLATE, ...snap.data() };
        this.emitState();
      }
      return this.certificateTemplate;
    } catch (err) {
      this.handleFirestoreError(err, OperationType.GET, path);
    }
  }

  async saveCertificateTemplate(input) {
    await this.initPromise;
    if (!this.isAdmin || !this.user) throw new Error('Bạn không có quyền quản trị.');

    const allowedStyles = ['classic-gold', 'royal-blue', 'national-crimson'];
    const templateStyle = allowedStyles.includes(input.templateStyle) ? input.templateStyle : 'classic-gold';
    const orgTitle = String(input.orgTitle || '').trim().slice(0, 100);
    const certHeading = String(input.certHeading || '').trim().slice(0, 80);
    const motto = String(input.motto || '').trim().slice(0, 140);
    const signerTitle = String(input.signerTitle || '').trim().slice(0, 80);
    const signerName = String(input.signerName || '').trim().slice(0, 80);

    if (orgTitle.length < 2 || certHeading.length < 2 || motto.length < 2 || signerTitle.length < 2 || signerName.length < 2) {
      throw new Error('Các nội dung trên mẫu giấy khen phải có ít nhất 2 ký tự.');
    }

    const path = 'settings/certificate';
    const payload = {
      templateStyle,
      orgTitle,
      certHeading,
      motto,
      signerTitle,
      signerName,
      updatedBy: this.user.uid,
      updatedAt: serverTimestamp()
    };

    try {
      await setDoc(doc(this.db, 'settings', 'certificate'), payload);
      this.certificateTemplate = { ...DEFAULT_CERTIFICATE_TEMPLATE, ...payload };
      this.emitState();
      return this.certificateTemplate;
    } catch (err) {
      this.handleFirestoreError(err, OperationType.WRITE, path);
    }
  }
}

const firebaseService = new FirebaseService();
window.firebaseService = firebaseService;
window.dispatchEvent(new CustomEvent('olykids:firebase-ready', { detail: firebaseService }));
export default firebaseService;
