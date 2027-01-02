class AdminPanel {
    constructor() {
        this.activeSubTab = 'sessions';
        this.sessions = [];
        this.users = [];
        this.editingCode = null;
        this.previewQuestions = [];
        this.previewMeta = null;
        this.showPreviewAnswers = true;
        this.previewTypeFilter = 'all';
        this.pendingLockUserId = null;
    }

    escapeHtml(str) {
        return String(str ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    formatDateTime(isoStr) {
        if (!isoStr) return '—';
        const d = new Date(isoStr);
        if (Number.isNaN(d.getTime())) return isoStr;
        return d.toLocaleString('vi-VN', {
            hour: '2-digit',
            minute: '2-digit',
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        });
    }

    getSessionStatus(session) {
        if (!session.isActive) {
            return { key: 'paused', label: 'Tạm dừng', cls: 'bg-slate-100 text-slate-600 border-slate-200' };
        }
        const now = Date.now();
        const start = new Date(session.startTime).getTime();
        const end = new Date(session.endTime).getTime();
        if (!Number.isNaN(start) && now < start) {
            return { key: 'upcoming', label: 'Sắp mở', cls: 'bg-sky-50 text-sky-700 border-sky-200' };
        }
        if (!Number.isNaN(end) && now > end) {
            return { key: 'ended', label: 'Đã kết thúc', cls: 'bg-rose-50 text-rose-700 border-rose-200' };
        }
        return { key: 'live', label: 'Đang diễn ra', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
    }

    toLocalDateTimeInput(date) {
        const pad = (n) => String(n).padStart(2, '0');
        return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
    }

    async openPanel(subTab = 'sessions') {
        if (!window.firebaseService?.isAdmin) {
            app.showToast('Vui lòng đăng nhập tài khoản Quản trị viên để truy cập.', 'warning');
            return;
        }
        this.switchSubTab(subTab);
        this.initSessionFormDefaults();
        await Promise.all([this.loadSessions(), this.loadUsers(), this.syncCertificateForm()]);
    }

    switchSubTab(subTab) {
        this.activeSubTab = subTab;
        const panels = {
            sessions: 'adminSessionsTab',
            accounts: 'adminAccountsTab',
            preview: 'adminPreviewTab',
            certificate: 'adminCertificateTab'
        };
        Object.entries(panels).forEach(([key, id]) => {
            const el = document.getElementById(id);
            if (el) el.classList.toggle('hidden', key !== subTab);
        });
        document.querySelectorAll('[data-admin-tab]').forEach(btn => {
            const active = btn.dataset.adminTab === subTab;
            btn.className = active
                ? 'px-4 py-2 rounded-full text-xs sm:text-sm font-extrabold bg-amber-400 text-[#4a3008] shadow-xs transition whitespace-nowrap'
                : 'px-4 py-2 rounded-full text-xs sm:text-sm font-extrabold bg-[#fffcf5] text-[#6e4b1f] border border-[#eadcc2] hover:bg-amber-50 transition whitespace-nowrap';
        });
        if (subTab === 'preview') this.renderPreviewQuickChips();
        if (subTab === 'certificate') this.updateCertificateLivePreview();
        if (window.lucide) lucide.createIcons();
    }

    initSessionFormDefaults() {
        const startEl = document.getElementById('adminSessionStart');
        const endEl = document.getElementById('adminSessionEnd');
        if (startEl && !startEl.value) {
            const now = new Date();
            const later = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
            startEl.value = this.toLocalDateTimeInput(now);
            if (endEl) endEl.value = this.toLocalDateTimeInput(later);
        }
        this.updateSessionFileHint();
    }

    updateSessionFileHint() {
        const grade = parseInt(document.getElementById('adminSessionGrade')?.value, 10) || 5;
        const round = parseInt(document.getElementById('adminSessionRound')?.value, 10) || 5;
        const hintEl = document.getElementById('adminSessionFileHint');
        if (!hintEl) return;
        const stage = questionManager.getStageForRound(round);
        const fileCode = questionManager.getExamFileCode(grade, round);
        hintEl.textContent = `Đề áp dụng: ${fileCode.toUpperCase()} (${stage.name})`;
    }

    async loadSessions() {
        if (!window.firebaseService?.isAdmin) return;
        try {
            this.sessions = await window.firebaseService.listExamSessions(true);
            this.sessions.sort((a, b) => String(a.code).localeCompare(String(b.code)));
            this.renderSessionsList();
            this.renderPreviewQuickChips();
            this.updateAdminStats();
        } catch (err) {
            console.error(err);
            app.showToast('Không thể tải danh sách ca thi.', 'error');
        }
    }

    renderSessionsList() {
        const list = document.getElementById('adminSessionsList');
        if (!list) return;
        if (!this.sessions.length) {
            list.innerHTML = `
                <div class="text-center py-8 bg-[#fffcf5] rounded-2xl border border-dashed border-[#eadcc2] text-sm font-bold text-[#8c6b3f]">
                    Chưa có ca thi nào. Hãy tạo ca thi đầu tiên ở biểu mẫu phía trên.
                </div>
            `;
            return;
        }

        list.innerHTML = this.sessions.map(s => {
            const st = this.getSessionStatus(s);
            const fileCode = questionManager.getExamFileCode(s.grade, s.round).toUpperCase();
            const safeCode = this.escapeHtml(s.code);
            return `
                <div class="bg-[#fffcf5] rounded-2xl p-4 border border-[#efe5d0] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div class="space-y-1 min-w-0">
                        <div class="flex flex-wrap items-center gap-2">
                            <span class="font-mono font-extrabold text-xs px-2.5 py-0.5 rounded-full bg-amber-100 text-[#6e4b1f] border border-amber-300">${safeCode}</span>
                            <span class="text-xs font-extrabold px-2.5 py-0.5 rounded-full border ${st.cls}">${st.label}</span>
                            <span class="text-xs font-bold text-slate-500">Lớp ${s.grade} · Vòng ${s.round} (${fileCode})</span>
                        </div>
                        <div class="font-extrabold text-[#1e3a5f] text-sm sm:text-base">${this.escapeHtml(s.title)}</div>
                        <div class="text-xs font-semibold text-slate-600 flex flex-wrap gap-x-4 gap-y-1">
                            <span>⏱ ${s.durationMinutes} phút · ${s.questionCount} câu</span>
                            <span>📅 ${this.formatDateTime(s.startTime)} → ${this.formatDateTime(s.endTime)}</span>
                        </div>
                    </div>
                    <div class="flex flex-wrap items-center gap-2 shrink-0">
                        <button onclick="adminPanel.previewSessionByCode('${safeCode}')" class="px-3 py-1.5 rounded-xl text-xs font-extrabold bg-sky-100 hover:bg-sky-200 text-sky-800 transition flex items-center gap-1">
                            <i data-lucide="eye" class="w-3.5 h-3.5"></i><span>Xem trước đề</span>
                        </button>
                        <button onclick="adminPanel.editSession('${safeCode}')" class="px-3 py-1.5 rounded-xl text-xs font-extrabold bg-amber-100 hover:bg-amber-200 text-amber-900 transition">Sửa</button>
                        <button onclick="adminPanel.toggleSessionActive('${safeCode}', ${!s.isActive})" class="px-3 py-1.5 rounded-xl text-xs font-extrabold ${s.isActive ? 'bg-slate-100 hover:bg-slate-200 text-slate-700' : 'bg-emerald-100 hover:bg-emerald-200 text-emerald-800'} transition">
                            ${s.isActive ? 'Tạm dừng' : 'Mở lại'}
                        </button>
                        <button onclick="adminPanel.confirmDeleteSession('${safeCode}')" class="px-3 py-1.5 rounded-xl text-xs font-extrabold bg-rose-50 hover:bg-rose-100 text-rose-700 transition">Xóa</button>
                    </div>
                </div>
            `;
        }).join('');
        if (window.lucide) lucide.createIcons();
    }

    editSession(code) {
        const s = this.sessions.find(item => item.code === code);
        if (!s) return;
        this.editingCode = s.code;
        const codeInput = document.getElementById('adminSessionCode');
        if (codeInput) {
            codeInput.value = s.code;
            codeInput.disabled = true;
        }
        document.getElementById('adminSessionTitle').value = s.title;
        document.getElementById('adminSessionGrade').value = String(s.grade);
        document.getElementById('adminSessionRound').value = String(s.round);
        document.getElementById('adminSessionCount').value = String(s.questionCount);
        document.getElementById('adminSessionDuration').value = String(s.durationMinutes);
        document.getElementById('adminSessionStart').value = s.startTime;
        document.getElementById('adminSessionEnd').value = s.endTime;
        document.getElementById('adminSessionActive').checked = Boolean(s.isActive);
        document.getElementById('adminSessionSubmitBtn').textContent = 'Cập Nhật Ca Thi';
        document.getElementById('adminSessionCancelBtn')?.classList.remove('hidden');
        this.updateSessionFileHint();
        document.getElementById('adminSessionForm')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    resetSessionForm() {
        this.editingCode = null;
        const codeInput = document.getElementById('adminSessionCode');
        if (codeInput) {
            codeInput.value = '';
            codeInput.disabled = false;
        }
        document.getElementById('adminSessionTitle').value = '';
        document.getElementById('adminSessionGrade').value = '5';
        document.getElementById('adminSessionRound').value = '5';
        document.getElementById('adminSessionCount').value = '30';
        document.getElementById('adminSessionDuration').value = '30';
        document.getElementById('adminSessionActive').checked = true;
        document.getElementById('adminSessionSubmitBtn').textContent = 'Lưu Ca Thi Đấu';
        document.getElementById('adminSessionCancelBtn')?.classList.add('hidden');
        this.initSessionFormDefaults();
    }

    async saveSessionFromForm(event) {
        if (event) event.preventDefault();
        const payload = {
            code: this.editingCode || document.getElementById('adminSessionCode')?.value,
            title: document.getElementById('adminSessionTitle')?.value,
            grade: document.getElementById('adminSessionGrade')?.value,
            round: document.getElementById('adminSessionRound')?.value,
            questionCount: document.getElementById('adminSessionCount')?.value,
            durationMinutes: document.getElementById('adminSessionDuration')?.value,
            startTime: document.getElementById('adminSessionStart')?.value,
            endTime: document.getElementById('adminSessionEnd')?.value,
            isActive: document.getElementById('adminSessionActive')?.checked
        };

        try {
            await window.firebaseService.saveExamSession(payload, Boolean(this.editingCode));
            app.showToast(this.editingCode ? 'Đã cập nhật lịch thi đấu!' : 'Đã tạo ca thi đấu mới!', 'success');
            this.resetSessionForm();
            await this.loadSessions();
            app.renderOfficialExams();
        } catch (err) {
            app.showToast(err.message || 'Không thể lưu ca thi.', 'error');
        }
    }

    async toggleSessionActive(code, nextState) {
        try {
            await window.firebaseService.toggleExamSessionActive(code, nextState);
            app.showToast(nextState ? `Đã mở lại ca thi ${code}` : `Đã tạm dừng ca thi ${code}`, 'info');
            await this.loadSessions();
            app.renderOfficialExams();
        } catch (err) {
            app.showToast('Không thể cập nhật trạng thái ca thi.', 'error');
        }
    }

    confirmDeleteSession(code) {
        app.openConfirmModal(
            `Xóa ca thi ${code}?`,
            'Ca thi này sẽ bị xóa vĩnh viễn khỏi lịch thi đấu chính thức.',
            async () => {
                try {
                    await window.firebaseService.deleteExamSession(code);
                    app.showToast(`Đã xóa ca thi ${code}`, 'success');
                    await this.loadSessions();
                    app.renderOfficialExams();
                } catch {
                    app.showToast('Không thể xóa ca thi.', 'error');
                }
            }
        );
    }

    async loadUsers() {
        if (!window.firebaseService?.isAdmin) return;
        try {
            this.users = await window.firebaseService.listUsers();
            this.users.sort((a, b) => (a.role === 'admin' ? -1 : 1) - (b.role === 'admin' ? -1 : 1));
            this.renderUsersList();
            this.updateAdminStats();
        } catch (err) {
            console.error(err);
            app.showToast('Không thể tải danh sách tài khoản.', 'error');
        }
    }

    renderUsersList() {
        const list = document.getElementById('adminUsersList');
        if (!list) return;
        const keyword = (document.getElementById('adminUserSearch')?.value || '').trim().toLowerCase();
        const statusFilter = document.getElementById('adminUserFilter')?.value || 'all';
        const myUid = window.firebaseService?.user?.uid;

        const filtered = this.users.filter(u => {
            if (statusFilter === 'active' && u.isLocked) return false;
            if (statusFilter === 'locked' && !u.isLocked) return false;
            if (keyword) {
                const hay = `${u.displayName || ''} ${u.email || ''}`.toLowerCase();
                if (!hay.includes(keyword)) return false;
            }
            return true;
        });

        if (!filtered.length) {
            list.innerHTML = `<div class="text-center py-8 bg-[#fffcf5] rounded-2xl border border-dashed border-[#eadcc2] text-sm font-bold text-[#8c6b3f]">Không tìm thấy tài khoản phù hợp.</div>`;
            return;
        }

        list.innerHTML = filtered.map(u => {
            const isSelf = u.uid === myUid;
            const safeUid = this.escapeHtml(u.uid);
            const roleBadge = u.role === 'admin'
                ? '<span class="px-2 py-0.5 rounded-full text-[11px] font-extrabold bg-amber-100 text-amber-900 border border-amber-300">Quản trị viên</span>'
                : '<span class="px-2 py-0.5 rounded-full text-[11px] font-extrabold bg-sky-100 text-sky-800">Học sinh</span>';
            const lockBadge = u.isLocked
                ? '<span class="px-2 py-0.5 rounded-full text-[11px] font-extrabold bg-rose-100 text-rose-700 border border-rose-200">Đang bị khóa</span>'
                : '<span class="px-2 py-0.5 rounded-full text-[11px] font-extrabold bg-emerald-100 text-emerald-700 border border-emerald-200">Đang hoạt động</span>';

            return `
                <div class="bg-[#fffcf5] rounded-2xl p-4 border ${u.isLocked ? 'border-rose-200' : 'border-[#efe5d0]'} flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div class="space-y-1 min-w-0">
                        <div class="flex flex-wrap items-center gap-2">
                            <span class="font-extrabold text-[#1e3a5f] text-sm sm:text-base">${this.escapeHtml(u.displayName)}</span>
                            ${roleBadge}
                            ${lockBadge}
                        </div>
                        <div class="text-xs font-semibold text-slate-600 break-all">${this.escapeHtml(u.email)} · Lớp ${u.grade || 5} · ★ ${u.stars || 0}</div>
                        ${u.isLocked && u.lockReason ? `<div class="text-xs font-bold text-rose-600">Lý do khóa: ${this.escapeHtml(u.lockReason)}</div>` : ''}
                    </div>
                    <div class="flex flex-wrap items-center gap-2 shrink-0">
                        ${isSelf ? '<span class="text-xs font-bold text-slate-400 px-2">Tài khoản của bạn</span>' : `
                            ${u.isLocked
                                ? `<button onclick="adminPanel.unlockUser('${safeUid}')" class="px-3.5 py-1.5 rounded-xl text-xs font-extrabold bg-emerald-500 hover:bg-emerald-600 text-white transition flex items-center gap-1"><i data-lucide="lock-open" class="w-3.5 h-3.5"></i><span>Mở khóa</span></button>`
                                : `<button onclick="adminPanel.openLockModal('${safeUid}', '${this.escapeHtml(u.displayName)}')" class="px-3.5 py-1.5 rounded-xl text-xs font-extrabold bg-rose-500 hover:bg-rose-600 text-white transition flex items-center gap-1"><i data-lucide="lock" class="w-3.5 h-3.5"></i><span>Khóa tài khoản</span></button>`
                            }
                            <button onclick="adminPanel.confirmDeleteUser('${safeUid}', '${this.escapeHtml(u.displayName)}')" class="px-3 py-1.5 rounded-xl text-xs font-extrabold bg-slate-100 hover:bg-slate-200 text-slate-700 transition">Xóa</button>
                        `}
                    </div>
                </div>
            `;
        }).join('');
        if (window.lucide) lucide.createIcons();
    }

    async addManagedStudent(event) {
        if (event) event.preventDefault();
        const displayName = document.getElementById('newStudentName')?.value || '';
        const email = document.getElementById('newStudentEmail')?.value || '';
        const grade = document.getElementById('newStudentGrade')?.value || '5';
        try {
            await window.firebaseService.createManagedStudent({ displayName, email, grade });
            document.getElementById('newStudentName').value = '';
            document.getElementById('newStudentEmail').value = '';
            app.showToast('Đã thêm tài khoản học sinh vào danh sách quản lý!', 'success');
            await this.loadUsers();
        } catch (err) {
            app.showToast(err.message || 'Không thể thêm tài khoản.', 'error');
        }
    }

    openLockModal(userId, displayName) {
        this.pendingLockUserId = userId;
        document.getElementById('lockTargetName').textContent = displayName;
        document.getElementById('lockReasonInput').value = 'Tạm khóa để kiểm tra quy chế thi';
        const modal = document.getElementById('lockAccountModal');
        modal?.classList.remove('hidden');
        modal?.classList.add('flex');
    }

    closeLockModal() {
        this.pendingLockUserId = null;
        const modal = document.getElementById('lockAccountModal');
        modal?.classList.add('hidden');
        modal?.classList.remove('flex');
    }

    async confirmLockUser() {
        if (!this.pendingLockUserId) return;
        const reason = document.getElementById('lockReasonInput')?.value || 'Tạm khóa bởi Quản trị viên';
        try {
            await window.firebaseService.toggleUserLock(this.pendingLockUserId, true, reason);
            this.closeLockModal();
            app.showToast('Đã khóa tài khoản thành công.', 'warning');
            await this.loadUsers();
        } catch {
            app.showToast('Không thể khóa tài khoản.', 'error');
        }
    }

    async unlockUser(userId) {
        try {
            await window.firebaseService.toggleUserLock(userId, false, '');
            app.showToast('Đã mở khóa tài khoản thành công!', 'success');
            await this.loadUsers();
        } catch {
            app.showToast('Không thể mở khóa tài khoản.', 'error');
        }
    }

    confirmDeleteUser(userId, displayName) {
        app.openConfirmModal(
            `Xóa tài khoản ${displayName}?`,
            'Hồ sơ tài khoản này sẽ bị xóa khỏi hệ thống quản trị.',
            async () => {
                try {
                    await window.firebaseService.deleteManagedUser(userId);
                    app.showToast('Đã xóa tài khoản.', 'success');
                    await this.loadUsers();
                } catch {
                    app.showToast('Không thể xóa tài khoản.', 'error');
                }
            }
        );
    }

    renderPreviewQuickChips() {
        const container = document.getElementById('adminPreviewChips');
        if (!container) return;
        if (!this.sessions.length) {
            container.innerHTML = '<span class="text-xs font-semibold text-slate-400">Chưa có mã ca thi đã lưu.</span>';
            return;
        }
        container.innerHTML = this.sessions.map(s => {
            const safe = this.escapeHtml(s.code);
            return `<button type="button" onclick="adminPanel.previewSessionByCode('${safe}')" class="px-3 py-1 rounded-full text-xs font-mono font-extrabold bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 transition">${safe} (Lớp ${s.grade}·V${s.round})</button>`;
        }).join('');
    }

    async previewSessionByCode(rawCode, fallbackGrade = null, fallbackRound = null) {
        if (!window.firebaseService?.isAdmin) {
            app.showToast('Chỉ Quản trị viên mới có quyền xem trước đề thi.', 'warning');
            return;
        }
        const code = String(rawCode || document.getElementById('adminPreviewCodeInput')?.value || '').trim().toUpperCase();
        const inputEl = document.getElementById('adminPreviewCodeInput');
        if (inputEl && code) inputEl.value = code;

        let session = null;
        if (code) {
            session = this.sessions.find(s => s.code === code) || await window.firebaseService.getExamSessionByCode(code);
        }

        const grade = session?.grade ?? fallbackGrade ?? (parseInt(document.getElementById('adminPreviewGrade')?.value, 10) || storage.getGrade());
        const round = session?.round ?? fallbackRound ?? (parseInt(document.getElementById('adminPreviewRound')?.value, 10) || 5);
        const count = session?.questionCount ?? 30;
        const duration = session?.durationMinutes ?? 30;
        const fileCode = questionManager.getExamFileCode(grade, round);
        const stage = questionManager.getStageForRound(round);
        const questions = await questionManager.loadQuestions(grade, round, count);

        this.previewQuestions = questions;
        this.previewTypeFilter = 'all';
        this.previewMeta = {
            code: session?.code || code || 'XEM-THU',
            title: session?.title || `Đề ôn luyện Vòng ${round} · ${stage.name}`,
            grade,
            round,
            fileCode: fileCode.toUpperCase(),
            count: questions.length,
            duration,
            matchedSession: Boolean(session),
            startTime: session?.startTime || null,
            endTime: session?.endTime || null
        };

        if (document.getElementById('adminView')?.classList.contains('hidden')) {
            this.openExamPreviewModal();
        } else {
            this.switchSubTab('preview');
            this.renderPreviewContent('adminPreviewOutput');
        }
    }

    async previewFromOfficialModal() {
        const code = (document.getElementById('examSessionCode')?.value || '').trim().toUpperCase();
        if (!code) {
            app.showToast('Vui lòng nhập mã ca thi trước khi xem trước đề.', 'warning');
            return;
        }
        await this.previewSessionByCode(code, storage.getGrade(), app.selectedRound || 20);
    }

    openExamPreviewModal() {
        this.renderPreviewContent('examPreviewModalBody');
        const modal = document.getElementById('examPreviewModal');
        modal?.classList.remove('hidden');
        modal?.classList.add('flex');
    }

    closeExamPreviewModal() {
        const modal = document.getElementById('examPreviewModal');
        modal?.classList.add('hidden');
        modal?.classList.remove('flex');
    }

    togglePreviewAnswers(targetId) {
        this.showPreviewAnswers = !this.showPreviewAnswers;
        this.renderPreviewContent(targetId);
    }

    setPreviewTypeFilter(type, targetId) {
        this.previewTypeFilter = type;
        this.renderPreviewContent(targetId);
    }

    renderPreviewContent(targetId) {
        const container = document.getElementById(targetId);
        if (!container || !this.previewMeta) return;
        const m = this.previewMeta;
        const typeLabels = {
            all: 'Tất cả',
            mc: 'Trắc nghiệm',
            listening: 'Nghe hiểu',
            unscramble: 'Sắp xếp',
            fill: 'Điền khuyết',
            matching: 'Ghép cặp'
        };
        const visible = this.previewTypeFilter === 'all'
            ? this.previewQuestions
            : this.previewQuestions.filter(q => q.type === this.previewTypeFilter);

        const filterButtons = Object.entries(typeLabels).map(([k, label]) => `
            <button type="button" onclick="adminPanel.setPreviewTypeFilter('${k}', '${targetId}')" class="px-3 py-1 rounded-full text-xs font-extrabold transition ${
                this.previewTypeFilter === k ? 'bg-sky-500 text-white' : 'bg-white text-slate-600 border border-sky-200 hover:bg-sky-50'
            }">${label}</button>
        `).join('');

        const questionsHtml = visible.map(q => {
            let body = '';
            if (q.type === 'mc' || q.type === 'listening') {
                body = `<div class="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">` + q.options.map((opt, idx) => {
                    const isCorrect = idx === q.correctIndex && this.showPreviewAnswers;
                    return `<div class="px-3 py-2 rounded-xl border text-xs font-bold ${isCorrect ? 'bg-emerald-50 border-emerald-400 text-emerald-800' : 'bg-white border-slate-200 text-slate-700'}">
                        <span class="font-extrabold mr-1">${String.fromCharCode(65 + idx)}.</span>${this.escapeHtml(opt)} ${isCorrect ? '✓' : ''}
                    </div>`;
                }).join('') + `</div>`;
            } else if (q.type === 'matching') {
                body = `<div class="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">` + (q.pairs || []).map(p =>
                    `<div class="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-bold flex justify-between"><span>${this.escapeHtml(p.en)}</span><span class="text-amber-600">→</span><span>${this.escapeHtml(p.vi)}</span></div>`
                ).join('') + `</div>`;
            } else {
                body = this.showPreviewAnswers
                    ? `<div class="mt-2 text-xs font-extrabold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-xl">Đáp án đúng: ${this.escapeHtml(q.correctAnswer)}</div>`
                    : `<div class="mt-2 text-xs font-semibold text-slate-400 italic">Đáp án đang ẩn</div>`;
            }

            const audioBtn = q.audioText
                ? `<button type="button" onclick="audioManager.speak('${this.escapeHtml(q.audioText).replace(/'/g, "\\'")}')" class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-100 hover:bg-sky-200 text-sky-800 text-[11px] font-extrabold mt-2"><i data-lucide="volume-2" class="w-3.5 h-3.5"></i><span>Nghe thử: "${this.escapeHtml(q.audioText)}"</span></button>`
                : '';

            return `
                <div class="p-4 rounded-2xl bg-[#fffcf5] border border-[#efe5d0] space-y-1">
                    <div class="flex items-center justify-between gap-2 text-xs font-extrabold">
                        <span class="text-sky-700">Câu ${q.id} · ${typeLabels[q.type] || q.type}</span>
                        <span class="font-mono text-slate-400">${this.escapeHtml(q.sourceFile || m.fileCode)}</span>
                    </div>
                    <div class="font-extrabold text-sm text-[#1e3a5f]">${this.escapeHtml(q.question)}</div>
                    ${audioBtn}
                    ${body}
                    ${this.showPreviewAnswers ? `<div class="text-xs text-slate-600 font-semibold pt-1">💡 Giải thích: ${this.escapeHtml(q.explain)}</div>` : ''}
                </div>
            `;
        }).join('');

        container.innerHTML = `
            <div class="bg-sky-50/80 border border-sky-200 rounded-2xl p-4 space-y-3">
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <div>
                        <div class="flex flex-wrap items-center gap-2">
                            <span class="font-mono font-extrabold text-xs px-2.5 py-0.5 rounded-full bg-amber-200 text-[#4a3008]">${this.escapeHtml(m.code)}</span>
                            <span class="text-xs font-extrabold text-sky-800">Lớp ${m.grade} · Vòng ${m.round} · Bộ đề ${this.escapeHtml(m.fileCode)}</span>
                            ${m.matchedSession ? '<span class="text-[11px] font-extrabold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">Khớp ca thi đã cấu hình</span>' : '<span class="text-[11px] font-extrabold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full">Xem thử theo khối/vòng</span>'}
                        </div>
                        <h4 class="font-display text-lg font-extrabold text-[#1e3a5f] mt-1">${this.escapeHtml(m.title)}</h4>
                        <p class="text-xs font-semibold text-slate-600">Tổng ${m.count} câu hỏi · Thời lượng ${m.duration} phút${m.startTime ? ` · Lịch: ${this.formatDateTime(m.startTime)} → ${this.formatDateTime(m.endTime)}` : ''}</p>
                    </div>
                    <button type="button" onclick="adminPanel.togglePreviewAnswers('${targetId}')" class="px-3.5 py-2 rounded-xl text-xs font-extrabold ${this.showPreviewAnswers ? 'bg-emerald-500 text-white' : 'bg-white text-[#1e3a5f] border border-sky-200'} transition">
                        ${this.showPreviewAnswers ? 'Đang hiện đáp án' : 'Hiện đáp án'}
                    </button>
                </div>
                <div class="flex flex-wrap gap-1.5">${filterButtons}</div>
            </div>
            <div class="space-y-3 max-h-[54vh] overflow-y-auto pr-1 mt-3">${questionsHtml}</div>
        `;
        if (window.lucide) lucide.createIcons();
    }

    async syncCertificateForm() {
        const tpl = await window.firebaseService.loadCertificateTemplate();
        const setVal = (id, val) => {
            const el = document.getElementById(id);
            if (el) el.value = val || '';
        };
        setVal('certTplStyle', tpl.templateStyle);
        setVal('certTplOrg', tpl.orgTitle);
        setVal('certTplHeading', tpl.certHeading);
        setVal('certTplMotto', tpl.motto);
        setVal('certTplSignerTitle', tpl.signerTitle);
        setVal('certTplSignerName', tpl.signerName);
        this.updateCertificateLivePreview();
    }

    getCertificateFormValues() {
        return {
            templateStyle: document.getElementById('certTplStyle')?.value || 'classic-gold',
            orgTitle: document.getElementById('certTplOrg')?.value || 'BAN TỔ CHỨC ĐẤU TRƯỜNG TIẾNG ANH OLYKIDS',
            certHeading: document.getElementById('certTplHeading')?.value || 'GIẤY KHEN DANH DỰ',
            motto: document.getElementById('certTplMotto')?.value || 'Ghi nhận thành tích xuất sắc và tinh thần chinh phục Tiếng Anh năng động',
            signerTitle: document.getElementById('certTplSignerTitle')?.value || 'TRƯỞNG BAN TỔ CHỨC',
            signerName: document.getElementById('certTplSignerName')?.value || 'Hội Đồng Học Thuật OlyKids'
        };
    }

    renderCertificateHtml(template, info = {}) {
        const style = template?.templateStyle || 'classic-gold';
        const frameClass = `cert-frame-${style}`;
        const accentMap = {
            'classic-gold': { badge: 'bg-amber-400 text-[#4a3008]', line: 'border-amber-300', score: 'text-amber-700' },
            'royal-blue': { badge: 'bg-sky-600 text-white', line: 'border-sky-300', score: 'text-sky-700' },
            'national-crimson': { badge: 'bg-rose-600 text-white', line: 'border-rose-300', score: 'text-rose-700' }
        };
        const acc = accentMap[style] || accentMap['classic-gold'];
        const studentName = this.escapeHtml(info.name || 'NGUYỄN BẢO NAM');
        const studentClass = this.escapeHtml(info.studentClass || '5A');
        const school = this.escapeHtml(info.school || 'Tiểu học Kim Đồng');
        const rankingTitle = this.escapeHtml(info.rankingTitle || 'Thần Đồng Tiếng Anh (Giải Nhất)');
        const score = this.escapeHtml(info.score ?? '1950');
        const examTitle = this.escapeHtml(info.examTitle || 'Vòng Chung Kết Quốc Gia');
        const dateStr = this.escapeHtml(info.date || new Date().toLocaleDateString('vi-VN'));

        return `
            <div class="printable-certificate ${frameClass} rounded-3xl p-6 sm:p-8 text-center relative overflow-hidden space-y-4">
                <div class="flex items-center justify-center gap-2">
                    <span class="text-xl">🌟</span>
                    <p class="text-[11px] sm:text-xs font-extrabold uppercase tracking-widest opacity-85">${this.escapeHtml(template?.orgTitle)}</p>
                    <span class="text-xl">🌟</span>
                </div>
                <div class="space-y-1">
                    <h3 class="font-display text-2xl sm:text-4xl font-extrabold tracking-wide">${this.escapeHtml(template?.certHeading)}</h3>
                    <p class="text-xs font-bold opacity-80">Trân trọng trao tặng học sinh</p>
                </div>
                <div class="py-2">
                    <div class="font-display text-2xl sm:text-3xl font-extrabold uppercase tracking-wide">${studentName}</div>
                    <div class="text-xs sm:text-sm font-bold opacity-85 mt-1">Lớp ${studentClass} · Trường ${school}</div>
                </div>
                <div class="inline-block px-5 py-1.5 rounded-full text-xs sm:text-sm font-extrabold shadow-xs ${acc.badge}">
                    ${rankingTitle}
                </div>
                <p class="text-xs sm:text-sm font-semibold max-w-lg mx-auto opacity-90">${this.escapeHtml(template?.motto)}</p>
                <div class="grid grid-cols-3 gap-2 pt-3 border-t ${acc.line} text-xs font-bold">
                    <div><span class="opacity-70 block">Kỳ thi</span><span>${examTitle}</span></div>
                    <div><span class="opacity-70 block">Điểm đạt được</span><span class="text-base font-extrabold ${acc.score} tabular-nums">${score} / 2000</span></div>
                    <div><span class="opacity-70 block">Ngày cấp</span><span>${dateStr}</span></div>
                </div>
                <div class="flex items-end justify-between pt-4 text-xs">
                    <div class="flex items-center gap-2 text-left">
                        <img src="./images/tiger_cub_portrait.jpg" alt="Biểu trưng OlyKids" referrerpolicy="no-referrer" class="w-12 h-12 rounded-2xl border-2 border-amber-300 object-cover shadow-xs"/>
                        <div class="leading-tight">
                            <div class="font-extrabold text-[11px] uppercase">Chứng nhận OlyKids</div>
                            <div class="text-[10px] opacity-75">Mã xác thực điện tử</div>
                        </div>
                    </div>
                    <div class="text-center">
                        <div class="text-[10px] font-extrabold uppercase opacity-75">${this.escapeHtml(template?.signerTitle)}</div>
                        <div class="font-display text-base font-extrabold mt-2">${this.escapeHtml(template?.signerName)}</div>
                    </div>
                </div>
            </div>
        `;
    }

    updateCertificateLivePreview() {
        const container = document.getElementById('adminCertLivePreview');
        if (!container) return;
        const tpl = this.getCertificateFormValues();
        const sample = {
            name: document.getElementById('certSampleName')?.value || 'NGUYỄN BẢO NAM',
            studentClass: document.getElementById('certSampleClass')?.value || '5A',
            school: document.getElementById('certSampleSchool')?.value || 'Tiểu học Kim Đồng',
            rankingTitle: document.getElementById('certSampleRank')?.value || 'Thần Đồng Tiếng Anh (Giải Nhất)',
            score: document.getElementById('certSampleScore')?.value || '1950',
            examTitle: 'Vòng Chung Kết Quốc Gia'
        };
        container.innerHTML = this.renderCertificateHtml(tpl, sample);
    }

    async saveCertificateTemplate() {
        try {
            const tpl = this.getCertificateFormValues();
            await window.firebaseService.saveCertificateTemplate(tpl);
            app.showToast('Đã lưu mẫu giấy khen thành công!', 'success');
            this.updateCertificateLivePreview();
        } catch (err) {
            app.showToast(err.message || 'Không thể lưu mẫu giấy khen.', 'error');
        }
    }

    printSampleCertificate() {
        window.print();
    }

    updateAdminStats() {
        const totalSessions = this.sessions.length;
        const liveSessions = this.sessions.filter(s => this.getSessionStatus(s).key === 'live').length;
        const totalUsers = this.users.length;
        const lockedUsers = this.users.filter(u => u.isLocked).length;

        const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = String(v); };
        set('statTotalSessions', totalSessions);
        set('statLiveSessions', liveSessions);
        set('statTotalUsers', totalUsers);
        set('statLockedUsers', lockedUsers);
    }
}

const adminPanel = new AdminPanel();
window.adminPanel = adminPanel;
