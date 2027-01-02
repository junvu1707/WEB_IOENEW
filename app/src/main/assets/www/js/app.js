class App {
    constructor() {
        this.activeTab = 'map';
        this.selectedRound = null;
        this.isOfficialExam = false;
        this.pendingOfficialExamTitle = null;
        this.pendingOfficialSession = null;
        this.pendingProfileGrade = storage.getGrade();
        this.tigerMsgIndex = 0;
        this.confirmCallback = null;
        this.matchingSelection = null;
        this.authState = { user: null, isAdmin: false, isLocked: false, lockReason: '' };

        this.tigerMessages = [
            'Cố lên bạn ơi!',
            'Cùng chinh phục 20 vòng nào!',
            'Cúp vàng Vòng 20 đang chờ bạn!',
            'Hổ con tin bạn làm được!',
            'Ghé Cửa Hàng sắm đồ xinh nhé!'
        ];

        this.mapNodeCoords = [
            { round: 1, left: '20.5%', top: '92.5%' },
            { round: 2, left: '36%', top: '86.5%' },
            { round: 3, left: '56%', top: '86.2%' },
            { round: 4, left: '77%', top: '83.2%' },
            { round: 5, left: '69%', top: '76.2%' },
            { round: 6, left: '50%', top: '74.8%' },
            { round: 7, left: '31%', top: '72.8%' },
            { round: 8, left: '19%', top: '68.2%' },
            { round: 9, left: '22%', top: '61.8%' },
            { round: 10, left: '36%', top: '56.8%' },
            { round: 11, left: '54%', top: '54.4%' },
            { round: 12, left: '72%', top: '51.8%' },
            { round: 13, left: '79%', top: '46.8%' },
            { round: 14, left: '62%', top: '43.4%' },
            { round: 15, left: '42%', top: '43.2%' },
            { round: 16, left: '22%', top: '38.5%' },
            { round: 17, left: '33.5%', top: '34%' },
            { round: 18, left: '63%', top: '34.5%' },
            { round: 19, left: '48.5%', top: '25.5%' },
            { round: 20, left: '49.5%', top: '15.2%' }
        ];

        this.mapStageLabels = [
            { cluster: 1, title: 'Xuất phát', left: '80%', top: '91.5%' },
            { cluster: 2, title: 'Ôn luyện cấp trường', left: '21%', top: '80%' },
            { cluster: 3, title: 'Ôn luyện cấp phường', left: '80%', top: '59.5%' },
            { cluster: 4, title: 'Ôn luyện cấp tỉnh', left: '20%', top: '48.5%' },
            { cluster: 5, title: 'Chinh phục đỉnh cao', left: '21%', top: '22.5%' }
        ];

        this.shopCatalog = [
            { name: 'Mũ Phù Thủy', price: 200, emoji: '🧙', desc: 'Tăng thêm tự tin khi giải câu hỏi khó.' },
            { name: 'Kính Sành Điệu', price: 150, emoji: '🕶️', desc: 'Phụ kiện siêu ngầu cho Hổ Con đi học.' },
            { name: 'Áo Choàng Siêu Nhân', price: 450, emoji: '🦸', desc: 'Bay cao vượt qua mọi chặng ôn luyện.' },
            { name: 'Vương Miện Vàng', price: 700, emoji: '👑', desc: 'Biểu tượng nhà vô địch Tiếng Anh nhí.' },
            { name: 'Khăn Choàng Đỏ', price: 180, emoji: '🧣', desc: 'Ấm áp đồng hành cùng bạn mỗi ngày.' },
            { name: 'Balo Thám Hiểm', price: 320, emoji: '🎒', desc: 'Sẵn sàng khám phá hòn đảo tri thức.' }
        ];

        this.init();
    }

    init() {
        this.updateHeaderStats();
        this.renderGradePopover();
        this.renderFullMap();
        this.renderGrades();
        this.renderPracticeStages();
        this.renderOfficialExams();
        this.renderShop();
        this.renderLeaderboardAndHistory();
        this.switchTab(this.activeTab);
        this.setupOutsideClickHandlers();
        this.bindFirebase();
        if (window.lucide) lucide.createIcons();
    }

    bindFirebase() {
        const attach = (svc) => {
            svc.onStateChange((state) => this.applyAuthState(state));
        };
        if (window.firebaseService) {
            attach(window.firebaseService);
        } else {
            window.addEventListener('olykids:firebase-ready', (e) => attach(e.detail), { once: true });
        }
    }

    applyAuthState(state) {
        this.authState = state;
        const isSignedIn = Boolean(state.user || state.parentSession);
        const isAdmin = Boolean(state.isAdmin);
        const isLocked = Boolean(state.isLocked);

        const toggle = (id, show) => {
            const el = document.getElementById(id);
            if (el) el.classList.toggle('hidden', !show);
        };

        toggle('headerAuthBtn', !isSignedIn);
        toggle('headerAdminBadge', isAdmin);
        toggle('navAdmin', isAdmin);
        toggle('officialPreviewExamBtn', isAdmin);
        toggle('accountLockedBanner', isLocked);
        toggle('profileGoogleSignInBtn', !isSignedIn);
        toggle('profileSignedInBtns', isSignedIn);
        toggle('profileOpenAdminBtn', isAdmin);

        const reasonEl = document.getElementById('accountLockedReason');
        if (reasonEl && isLocked) {
            reasonEl.textContent = state.lockReason
                ? `Lý do: ${state.lockReason}. Vui lòng liên hệ Quản trị viên để được mở khóa.`
                : 'Vui lòng liên hệ Quản trị viên để được mở khóa lại.';
        }

        const emailEl = document.getElementById('profileAuthEmail');
        if (emailEl) {
            if (state.user) {
                emailEl.textContent = `${state.user.email} (${isAdmin ? 'Quản trị viên' : 'Học sinh'})`;
            } else if (state.parentSession) {
                emailEl.textContent = `${state.parentSession.email} (VIP · ${state.parentSession.activationCode})`;
            } else {
                emailEl.textContent = 'Chưa đăng nhập tài khoản';
            }
        }

        if (!isAdmin && this.activeTab === 'admin') {
            this.switchTab('map');
        }
        if (this.activeTab === 'exam') {
            this.renderScheduledSessions();
        }
        if (window.lucide) lucide.createIcons();
    }

    openAuthModal(mode = 'login') {
        this.switchAuthModalView(mode);
        const modal = document.getElementById('authModal');
        modal?.classList.remove('hidden');
        modal?.classList.add('flex');
        if (window.lucide) lucide.createIcons();
    }

    closeAuthModal() {
        const modal = document.getElementById('authModal');
        modal?.classList.add('hidden');
        modal?.classList.remove('flex');
    }

    switchAuthModalView(mode = 'login') {
        const isVip = mode === 'vip';
        document.getElementById('authLoginPanel')?.classList.toggle('hidden', isVip);
        document.getElementById('authVipPanel')?.classList.toggle('hidden', !isVip);
        document.getElementById('authVipSuccessBox')?.classList.add('hidden');

        const titleEl = document.getElementById('authModalTitle');
        const iconEl = document.getElementById('authModalIcon');
        if (titleEl) titleEl.textContent = isVip ? 'Đăng Ký Gói VIP' : 'Đăng Nhập OlyKids';
        if (iconEl) iconEl.setAttribute('data-lucide', isVip ? 'crown' : 'key-round');
        if (window.lucide) lucide.createIcons();
    }

    toggleLoginPassword() {
        const input = document.getElementById('loginParentPassword');
        if (!input) return;
        input.type = input.type === 'password' ? 'text' : 'password';
    }

    async submitActivationLogin(event) {
        if (event) event.preventDefault();
        const activationCode = (document.getElementById('loginActivationCode')?.value || '').trim().toUpperCase();
        const email = (document.getElementById('loginParentEmail')?.value || '').trim();
        const password = document.getElementById('loginParentPassword')?.value || '';
        const btn = document.getElementById('loginSubmitBtn');

        if (!activationCode || !email || !password) {
            this.showToast('Vui lòng nhập đầy đủ mã kích hoạt, email phụ huynh và mật khẩu.', 'warning');
            return;
        }

        try {
            if (btn) btn.disabled = true;
            await window.firebaseService.loginWithActivationCode({ activationCode, email, password });
            storage.unlockAllVip();
            document.getElementById('loginParentPassword').value = '';
            this.closeAuthModal();
            this.refreshAllViews();
            this.showToast('Đăng nhập và kích hoạt VIP thành công! Đã mở toàn bộ 20 vòng.', 'success');
        } catch (err) {
            this.showToast(err.message || 'Đăng nhập chưa thành công.', 'error');
        } finally {
            if (btn) btn.disabled = false;
        }
    }

    async submitVipRegistration(event) {
        if (event) event.preventDefault();
        const phone = (document.getElementById('vipRegPhone')?.value || '').trim();
        const email = (document.getElementById('vipRegEmail')?.value || '').trim();
        const pkgInput = document.querySelector('input[name="vipPackage"]:checked');
        const packageId = pkgInput ? pkgInput.value : 'vip_3y_1grade';
        const btn = document.getElementById('vipRegSubmitBtn');

        try {
            if (btn) btn.disabled = true;
            const res = await window.firebaseService.submitVipRegistration({ phone, email, packageId });
            const box = document.getElementById('authVipSuccessBox');
            const text = document.getElementById('authVipSuccessText');
            if (text) {
                text.textContent = `Gói "${res.packageLabel}" cho email ${res.email} (SĐT: ${res.phone}) đã được gửi. Liên hệ junvu.dev@gmail.com hoặc Zalo 0972.17.07.86 để nhận mã kích hoạt nhanh nhất!`;
            }
            box?.classList.remove('hidden');
            this.showToast('Đăng ký VIP thành công! Liên hệ Zalo 0972.17.07.86 để nhận mã nhanh.', 'success');
        } catch (err) {
            this.showToast(err.message || 'Không thể gửi đăng ký VIP lúc này.', 'error');
        } finally {
            if (btn) btn.disabled = false;
        }
    }

    isAccountLocked() {
        if (this.authState?.isLocked) {
            this.showToast('Tài khoản của bạn đang bị khóa bởi Quản trị viên!', 'error');
            return true;
        }
        return false;
    }

    async signInWithGoogle() {
        try {
            if (!window.firebaseService) {
                this.showToast('Hệ thống đang khởi tạo, vui lòng thử lại sau giây lát.', 'info');
                return;
            }
            await window.firebaseService.signInWithGoogle();
            this.closeAuthModal();
            setTimeout(() => {
                if (window.firebaseService?.isAdmin) {
                    this.showToast('Đăng nhập Quản trị viên thành công! Bạn có thể mở mục QUẢN TRỊ.', 'success');
                } else if (window.firebaseService?.user) {
                    this.showToast('Đăng nhập tài khoản học sinh thành công!', 'success');
                }
            }, 350);
        } catch (err) {
            if (err?.code !== 'auth/popup-closed-by-user') {
                this.showToast('Đăng nhập chưa thành công. Vui lòng thử lại.', 'error');
            }
        }
    }

    async signOut() {
        try {
            await window.firebaseService?.signOutUser();
            this.closeProfileModal();
            this.showToast('Đã đăng xuất tài khoản.', 'info');
        } catch {
            this.showToast('Không thể đăng xuất lúc này.', 'error');
        }
    }

    setupOutsideClickHandlers() {
        document.addEventListener('click', (e) => {
            const popover = document.getElementById('gradePopover');
            const btn = document.getElementById('mapGradeBtn');
            if (popover && !popover.classList.contains('hidden')) {
                if (!popover.contains(e.target) && btn && !btn.contains(e.target)) {
                    popover.classList.add('hidden');
                }
            }
        });
        window.addEventListener('resize', () => this.drawMatchingLines());
    }

    updateHeaderStats() {
        const grade = storage.getGrade();
        const coins = storage.getCoins();
        const stars = storage.getStars();
        const level = storage.getLevel();
        const progress = storage.getLevelProgress();
        const name = storage.getStudentName();
        const activeRound = storage.getCurrentActiveRound(grade);

        const setText = (id, val) => {
            const el = document.getElementById(id);
            if (el) el.textContent = val;
        };

        setText('coinDisplay', coins.toLocaleString('en-US'));
        setText('starDisplay', stars.toLocaleString('en-US'));
        setText('headerStudentName', name);
        setText('headerLevelText', `Lv. ${level}`);
        setText('mapGradeLabel', `Lớp ${grade}`);
        setText('jumpActiveLabel', `Tới Vòng ${activeRound}`);
        setText('shopCoinBalance', `Số dư: ${coins.toLocaleString('en-US')} xu`);

        const bar = document.getElementById('levelProgressBar');
        if (bar) bar.style.width = `${Math.max(15, progress)}%`;
    }

    switchTab(tab) {
        if (tab === 'admin' && !window.firebaseService?.isAdmin) {
            this.showToast('Vui lòng đăng nhập tài khoản Quản trị viên để mở mục này.', 'warning');
            return;
        }
        this.activeTab = tab;
        const views = {
            map: 'mapView',
            practice: 'practiceView',
            exam: 'officialView',
            shop: 'shopView',
            rank: 'rankView',
            admin: 'adminView'
        };

        ['mapView', 'practiceView', 'officialView', 'shopView', 'rankView', 'adminView', 'examView', 'resultsView'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.classList.add('hidden');
        });

        const targetEl = document.getElementById(views[tab] || 'mapView');
        if (targetEl) targetEl.classList.remove('hidden');

        document.querySelectorAll('[data-nav]').forEach(btn => {
            const isActive = btn.dataset.nav === tab;
            btn.classList.toggle('nav-tab-active', isActive);
            btn.style.opacity = isActive ? '1' : '0.88';
        });

        const bottomColors = {
            map: 'text-[#d99b3c] bg-[#fef5df]',
            practice: 'text-[#4895d9] bg-[#e6f3fd]',
            rank: 'text-[#7e62b5] bg-[#f1e9fc]',
            shop: 'text-[#3c8d64] bg-[#e4f7ec]'
        };
        document.querySelectorAll('[data-bottom-nav]').forEach(btn => {
            const key = btn.dataset.bottomNav;
            const isActive = key === tab;
            btn.className = isActive
                ? `p-2 rounded-2xl transition flex items-center justify-center ${bottomColors[key] || 'text-amber-600 bg-amber-50'}`
                : 'p-2 rounded-2xl transition flex items-center justify-center text-[#8b98a9] hover:text-[#5c6b7c]';
        });

        if (tab === 'map') this.renderFullMap();
        if (tab === 'practice') this.renderPracticeStages();
        if (tab === 'exam') this.renderOfficialExams();
        if (tab === 'shop') this.renderShop();
        if (tab === 'rank') this.renderLeaderboardAndHistory();
        if (tab === 'admin' && typeof adminPanel !== 'undefined') adminPanel.openPanel();
        if (window.lucide) lucide.createIcons();
    }

    toggleGradePopover() {
        const popover = document.getElementById('gradePopover');
        if (popover) popover.classList.toggle('hidden');
    }

    renderGradePopover() {
        const popover = document.getElementById('gradePopover');
        if (!popover) return;
        const currentGrade = storage.getGrade();
        popover.innerHTML = '';

        for (let g = 1; g <= 12; g++) {
            const btn = document.createElement('button');
            const active = g === currentGrade;
            btn.className = `py-1.5 rounded-xl text-xs font-extrabold transition ${
                active ? 'bg-amber-400 text-[#4a3008]' : 'bg-sky-50 hover:bg-sky-100 text-[#1e3a5f]'
            }`;
            btn.textContent = `Lớp ${g}`;
            btn.onclick = () => {
                storage.setGrade(g);
                popover.classList.add('hidden');
                this.refreshAllViews();
                this.showToast(`Đã chuyển sang Khối Lớp ${g}`, 'info');
            };
            popover.appendChild(btn);
        }
    }

    scrollToActiveRound() {
        const activeRound = storage.getCurrentActiveRound(storage.getGrade());
        const target = document.querySelector(`[data-round="${activeRound}"]`);
        if (target) {
            target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
    }

    getRoundStatus(grade, roundNum, activeRound) {
        const isCompleted = storage.isRoundCompleted(grade, roundNum);
        const isUnlocked = storage.isRoundUnlocked(grade, roundNum);
        if (isCompleted) return { status: 'done', isUnlocked: true };
        if (roundNum === activeRound && isUnlocked) return { status: 'current', isUnlocked: true };
        if (isUnlocked) return { status: 'unlocked', isUnlocked: true };
        return { status: 'locked', isUnlocked: false };
    }

    getTrophySvg() {
        return `
            <svg class="w-[clamp(74px,11vw,140px)] h-auto drop-shadow-md animate-float-gentle -mb-1" viewBox="0 0 180 134" fill="none">
                <path class="animate-sparkle" d="M38 40l3 8 8 3-8 3-3 8-3-8-8-3 8-3 3-8z" fill="#fde047" stroke="#92400e" stroke-width="1.3"/>
                <path class="animate-sparkle" d="M142 20l2.5 6.5 6.5 2.5-6.5 2.5-2.5 6.5-2.5-6.5-6.5-2.5 6.5-2.5 2.5-6.5z" fill="#fde047" stroke="#92400e" stroke-width="1.3"/>
                <path d="M62 24C44 24 42 50 58 56" stroke="#78350f" stroke-width="7" stroke-linecap="round"/>
                <path d="M62 24C44 24 42 50 58 56" stroke="#fbbf24" stroke-width="3.5" stroke-linecap="round"/>
                <path d="M118 24C136 24 138 50 122 56" stroke="#78350f" stroke-width="7" stroke-linecap="round"/>
                <path d="M118 24C136 24 138 50 122 56" stroke="#fbbf24" stroke-width="3.5" stroke-linecap="round"/>
                <path d="M60 18H120V44C120 64 106 76 90 76C74 76 60 64 60 44V18Z" fill="url(#trophyGrad20)" stroke="#6b3b10" stroke-width="3"/>
                <ellipse cx="90" cy="18" rx="30" ry="6" fill="#fef08a" stroke="#6b3b10" stroke-width="2.5"/>
                <path d="M90 34l3.5 7 7.8 1.1-5.6 5.5 1.3 7.7L90 51.6 83 55.3l1.3-7.7-5.6-5.5 7.8-1.1L90 34z" fill="#fef08a" stroke="#854d0e" stroke-width="1.8" stroke-linejoin="round"/>
                <rect x="83" y="75" width="14" height="14" rx="3" fill="#f59e0b" stroke="#6b3b10" stroke-width="2.5"/>
                <path d="M68 89H112L116 99H64L68 89Z" fill="#d97706" stroke="#6b3b10" stroke-width="2.5" stroke-linejoin="round"/>
                <path d="M22 93C50 112 130 112 158 93L150 114C124 128 56 128 30 114L22 93Z" fill="url(#ribbonGrad20)" stroke="#6b3b10" stroke-width="2.6" stroke-linejoin="round"/>
                <text x="90" y="115" text-anchor="middle" font-family="'Baloo 2', sans-serif" font-weight="800" font-size="12" fill="#5b3410">VÒNG 20 · QUỐC GIA</text>
                <defs>
                    <linearGradient id="trophyGrad20" x1="60" y1="18" x2="120" y2="76" gradientUnits="userSpaceOnUse">
                        <stop stop-color="#fde047"/>
                        <stop offset="0.5" stop-color="#fbbf24"/>
                        <stop offset="1" stop-color="#d97706"/>
                    </linearGradient>
                    <linearGradient id="ribbonGrad20" x1="22" y1="93" x2="158" y2="122" gradientUnits="userSpaceOnUse">
                        <stop stop-color="#fcd34d"/>
                        <stop offset="0.5" stop-color="#fef08a"/>
                        <stop offset="1" stop-color="#f59e0b"/>
                    </linearGradient>
                </defs>
            </svg>
        `;
    }

    getNodeIconSvg(status, roundNum) {
        if (roundNum === 20) {
            return this.getTrophySvg();
        }
        if (status === 'done') {
            return `
                <svg class="w-[clamp(18px,2.8vw,32px)] h-auto -mb-1.5 drop-shadow-sm relative z-10" viewBox="0 0 42 36" fill="none">
                    <path d="M6 19L16 29L36 7" stroke="#2f5d38" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
                    <path d="M6 19L16 29L36 7" stroke="#4ade80" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
            `;
        }
        if (status === 'current') {
            return `
                <svg class="w-[clamp(22px,3.3vw,38px)] h-auto -mb-1.5 drop-shadow-sm relative z-10 animate-float-gentle" viewBox="0 0 54 48" fill="none">
                    <path class="animate-sparkle" d="M10 18l2 5 5 2-5 2-2 5-2-5-5-2 5-2 2-5z" fill="#fde047" stroke="#92400e" stroke-width="1"/>
                    <path d="M24 44V8" stroke="#5b4032" stroke-width="3.5" stroke-linecap="round"/>
                    <path d="M25 10C32 7 38 13 46 11C43 16 44 21 47 25C39 27 32 22 25 25V10Z" fill="#fb923c" stroke="#5b4032" stroke-width="2.5" stroke-linejoin="round"/>
                </svg>
            `;
        }
        if (status === 'locked') {
            return `
                <svg class="w-[clamp(15px,2.2vw,24px)] h-auto -mb-1.5 relative z-10" viewBox="0 0 36 40" fill="none">
                    <path d="M12 17V12.5C12 9 14.7 6.2 18 6.2C21.3 6.2 24 9 24 12.5V17" stroke="#7c90a6" stroke-width="3.2" stroke-linecap="round"/>
                    <rect x="7.5" y="16" width="21" height="18" rx="5" fill="#e6eff7" stroke="#7c90a6" stroke-width="2.4"/>
                    <circle cx="18" cy="24" r="2.1" fill="#7c90a6"/>
                    <path d="M18 26V29.5" stroke="#7c90a6" stroke-width="2.1" stroke-linecap="round"/>
                </svg>
            `;
        }
        return '';
    }

    createRoundNodeButton(roundNum, left, top, grade, activeRound) {
        const { status, isUnlocked } = this.getRoundStatus(grade, roundNum, activeRound);
        const clusterId = Math.ceil(roundNum / 4);
        const stateModifier = status === 'current'
            ? 'stone-state-current'
            : status === 'locked'
                ? 'stone-state-locked'
                : '';

        let badgeHtml = '';
        if (roundNum === 1) {
            badgeHtml = `
                <span class="stone-badge-pill text-emerald-700 border-emerald-300">
                    <span class="w-3 h-3 rounded-full bg-emerald-500 text-white inline-flex items-center justify-center text-[8px]">${status === 'done' ? '✓' : '⚑'}</span>
                    <span>Xuất phát</span>
                </span>
            `;
        } else if (status === 'current') {
            badgeHtml = `
                <span class="stone-badge-pill text-amber-800 border-amber-300">
                    <span class="text-amber-500">★</span>
                    <span>Đang học</span>
                </span>
            `;
        } else if (status === 'done') {
            badgeHtml = `
                <span class="stone-badge-pill text-emerald-700 border-emerald-200">
                    <span class="w-3 h-3 rounded-full bg-emerald-500 text-white inline-flex items-center justify-center text-[8px]">✓</span>
                    <span>Xong</span>
                </span>
            `;
        }

        const btn = document.createElement('button');
        btn.className = 'map-node flex flex-col items-center focus-visible:outline-2 focus-visible:outline-sky-500 rounded-2xl';
        btn.style.left = left;
        btn.style.top = top;
        btn.dataset.round = String(roundNum);
        btn.setAttribute('aria-label', `Vòng ${roundNum}`);

        if (roundNum === 20) {
            btn.innerHTML = `
                ${this.getTrophySvg()}
                ${status === 'done' ? '<span class="stone-badge-pill text-emerald-700 border-emerald-200">✓ Đã chinh phục</span>' : ''}
            `;
        } else {
            btn.innerHTML = `
                ${this.getNodeIconSvg(status, roundNum)}
                <div class="stone-disc stone-cluster-${clusterId} ${stateModifier}">VÒNG ${roundNum}</div>
                ${badgeHtml}
            `;
        }

        btn.onclick = () => this.handleRoundClick(roundNum, isUnlocked);
        return btn;
    }

    renderFullMap() {
        const layer = document.getElementById('unifiedMapLayer');
        if (!layer) return;
        layer.innerHTML = '';

        const grade = storage.getGrade();
        const activeRound = storage.getCurrentActiveRound(grade);

        this.mapStageLabels.forEach(item => {
            const plaque = document.createElement('div');
            plaque.className = `stage-pill signpost-cluster-${item.cluster}`;
            plaque.style.left = item.left;
            plaque.style.top = item.top;
            plaque.textContent = item.title;
            layer.appendChild(plaque);
        });

        this.mapNodeCoords.forEach(item => {
            layer.appendChild(
                this.createRoundNodeButton(item.round, item.left, item.top, grade, activeRound)
            );
        });
    }

    petTigerMascot() {
        this.tigerMsgIndex = (this.tigerMsgIndex + 1) % this.tigerMessages.length;
        const bubbleText = document.getElementById('tigerBubbleText');
        const bubble = document.getElementById('tigerSpeechBubble');
        if (bubbleText) bubbleText.textContent = this.tigerMessages[this.tigerMsgIndex];
        if (bubble) {
            bubble.style.transform = 'translate(-50%, -58%) scale(1.06)';
            setTimeout(() => {
                bubble.style.transform = 'translate(-50%, -50%) scale(1)';
            }, 180);
        }
        audioManager.playCorrect();
    }

    renderGrades() {
        const container = document.getElementById('gradeSelector');
        if (!container) return;
        container.innerHTML = '';
        const currentGrade = storage.getGrade();

        for (let g = 1; g <= 12; g++) {
            const btn = document.createElement('button');
            const isActive = g === currentGrade;
            btn.className = `py-2 px-3 rounded-2xl font-extrabold text-xs sm:text-sm transition ${
                isActive
                    ? 'bg-amber-400 text-[#4a3008] shadow-sm border-2 border-amber-500'
                    : 'bg-sky-50 hover:bg-sky-100 text-[#1e3a5f] border border-sky-200'
            }`;
            btn.textContent = `Lớp ${g}`;
            btn.onclick = () => {
                storage.setGrade(g);
                this.refreshAllViews();
            };
            container.appendChild(btn);
        }
    }

    renderPracticeStages() {
        const container = document.getElementById('practiceContainer');
        if (!container) return;
        container.innerHTML = '';
        const grade = storage.getGrade();
        const activeRound = storage.getCurrentActiveRound(grade);

        const clusterStyles = {
            1: { card: 'bg-emerald-50/60 border-emerald-200', title: 'text-emerald-800', btn: 'bg-emerald-500 hover:bg-emerald-600 text-white' },
            2: { card: 'bg-purple-50/60 border-purple-200', title: 'text-purple-800', btn: 'bg-purple-500 hover:bg-purple-600 text-white' },
            3: { card: 'bg-sky-50/60 border-sky-200', title: 'text-sky-800', btn: 'bg-sky-500 hover:bg-sky-600 text-white' },
            4: { card: 'bg-rose-50/60 border-rose-200', title: 'text-rose-800', btn: 'bg-rose-500 hover:bg-rose-600 text-white' },
            5: { card: 'bg-amber-50/70 border-amber-300', title: 'text-amber-800', btn: 'bg-amber-400 hover:bg-amber-500 text-[#4a3008]' }
        };

        questionManager.stages.forEach(stage => {
            const theme = clusterStyles[stage.id] || clusterStyles[1];
            const section = document.createElement('div');
            section.className = 'space-y-3';

            let cardsHtml = '';
            for (let r = stage.start; r <= stage.end; r++) {
                const isDone = storage.isRoundCompleted(grade, r);
                const isUnlocked = storage.isRoundUnlocked(grade, r);
                const isCurrent = r === activeRound && isUnlocked && !isDone;

                const statusText = r === 1 && !isDone
                    ? 'Xuất phát'
                    : r === 20
                        ? (isDone ? 'Đã giành cúp' : 'Cúp Quốc gia')
                        : isDone
                            ? 'Đã hoàn thành'
                            : isCurrent
                                ? 'Đang học'
                                : isUnlocked
                                    ? 'Sẵn sàng'
                                    : 'Chưa mở khóa';

                const statusColor = isDone ? 'text-emerald-700' : isCurrent || r === 20 ? 'text-amber-700' : isUnlocked ? theme.title : 'text-slate-400';

                cardsHtml += `
                    <div class="rounded-3xl p-5 border-2 ${isCurrent ? 'bg-white border-amber-400 shadow-md' : `${theme.card} ${isUnlocked ? 'shadow-xs' : 'opacity-80'}`} flex flex-col justify-between gap-4 transition">
                        <div class="flex items-center justify-between">
                            <span class="text-xs font-extrabold ${statusColor}">${statusText}</span>
                            <i data-lucide="${r === 20 ? 'trophy' : isDone ? 'check-circle-2' : isUnlocked ? 'flag' : 'lock'}" class="w-4 h-4 ${statusColor}"></i>
                        </div>
                        <div class="text-center py-1">
                            <div class="font-display text-3xl font-extrabold text-[#1e3a5f]">Vòng ${r}</div>
                            <p class="text-xs text-slate-600 font-semibold mt-0.5">Lớp ${grade} · ${stage.name}</p>
                        </div>
                        <button onclick="app.handleRoundClick(${r}, ${isUnlocked})" class="w-full py-2.5 rounded-2xl font-extrabold text-xs transition ${
                            isUnlocked ? theme.btn : 'bg-white/80 hover:bg-white text-slate-600 border border-slate-200'
                        }">
                            ${isDone ? 'Ôn Lại Vòng' : isUnlocked ? 'Vào Học Ngay' : 'Mở Khóa'}
                        </button>
                    </div>
                `;
            }

            section.innerHTML = `
                <h3 class="font-display text-xl font-extrabold ${theme.title}">Chặng ${stage.id}: ${stage.name} (Vòng ${stage.start} – ${stage.end})</h3>
                <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">${cardsHtml}</div>
            `;
            container.appendChild(section);
        });

        if (window.lucide) lucide.createIcons();
    }

    renderOfficialExams() {
        const grid = document.getElementById('officialExamsGrid');
        if (!grid) return;
        grid.innerHTML = '';
        const grade = storage.getGrade();

        const exams = [
            { title: 'Vòng Cấp Trường', round: 5, fileCode: `l${grade}c2`, desc: 'Bài thi sát hạch đầu tiên với đồng hồ bấm giờ tiêu chuẩn.', icon: 'school', accent: 'bg-sky-50 border-sky-200 text-sky-700' },
            { title: 'Vòng Cấp Phường / Quận', round: 9, fileCode: `l${grade}c3`, desc: 'Cấu trúc đề tổng hợp nghe, từ vựng và ngữ pháp.', icon: 'map-pin', accent: 'bg-emerald-50 border-emerald-200 text-emerald-700' },
            { title: 'Vòng Cấp Tỉnh / Thành Phố', round: 13, fileCode: `l${grade}c4`, desc: 'Thi đấu nghiêm ngặt với cơ chế giám sát rời màn hình.', icon: 'award', accent: 'bg-amber-50 border-amber-200 text-amber-700' },
            { title: 'Chinh Phục Đỉnh Cao (Quốc Gia)', round: 20, fileCode: `l${grade}c5`, desc: 'Chinh phục chiếc cúp vàng danh giá nhất tại Vòng 20.', icon: 'trophy', accent: 'bg-orange-50 border-orange-200 text-orange-700' }
        ];

        exams.forEach(ex => {
            const card = document.createElement('div');
            card.className = 'bg-white rounded-3xl p-6 border-2 border-sky-100 shadow-sm flex flex-col justify-between gap-4';
            card.innerHTML = `
                <div class="flex items-start justify-between gap-3">
                    <div class="w-12 h-12 rounded-2xl border ${ex.accent} flex items-center justify-center shrink-0">
                        <i data-lucide="${ex.icon}" class="w-6 h-6"></i>
                    </div>
                </div>
                <div>
                    <h4 class="font-display text-xl font-extrabold text-[#1e3a5f]">${ex.title}</h4>
                    <p class="text-sm text-slate-500 font-semibold mt-1">${ex.desc}</p>
                </div>
                <button class="bg-amber-400 hover:bg-amber-500 text-[#4a3008] font-extrabold py-2.5 px-5 rounded-2xl text-sm transition self-start">
                    Đăng Ký & Vào Thi
                </button>
            `;
            card.querySelector('button').onclick = () => this.openOfficialExamModal(ex.title, ex.round);
            grid.appendChild(card);
        });

        this.renderScheduledSessions();
        if (window.lucide) lucide.createIcons();
    }

    async renderScheduledSessions() {
        const box = document.getElementById('scheduledSessionsBox');
        const grid = document.getElementById('scheduledSessionsGrid');
        if (!box || !grid || !window.firebaseService?.ready) return;

        try {
            const sessions = await window.firebaseService.listExamSessions(false);
            if (!sessions || !sessions.length) {
                box.classList.add('hidden');
                return;
            }
            box.classList.remove('hidden');
            const isAdmin = Boolean(window.firebaseService?.isAdmin);
            grid.innerHTML = '';

            sessions.forEach(s => {
                const st = typeof adminPanel !== 'undefined'
                    ? adminPanel.getSessionStatus(s)
                    : { label: 'Đang mở', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
                const card = document.createElement('div');
                card.className = 'bg-[#fffcf5] rounded-2xl p-4 border border-[#eadcc2] flex flex-col justify-between gap-3';
                card.innerHTML = `
                    <div class="space-y-1">
                        <div class="flex flex-wrap items-center justify-between gap-1.5">
                            <span class="font-mono font-extrabold text-xs px-2.5 py-0.5 rounded-full bg-amber-100 text-[#6e4b1f]">${adminPanel.escapeHtml(s.code)}</span>
                            <span class="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border ${st.cls}">${st.label}</span>
                        </div>
                        <div class="font-extrabold text-[#1e3a5f] text-sm">${adminPanel.escapeHtml(s.title)}</div>
                        <div class="text-xs font-semibold text-slate-600">Lớp ${s.grade} · Vòng ${s.round} · ${s.questionCount} câu · ${s.durationMinutes} phút</div>
                        <div class="text-[11px] font-semibold text-slate-500">${adminPanel.formatDateTime(s.startTime)} → ${adminPanel.formatDateTime(s.endTime)}</div>
                    </div>
                    <div class="flex flex-wrap gap-2">
                        <button data-join class="bg-amber-400 hover:bg-amber-500 text-[#4a3008] font-extrabold text-xs px-4 py-2 rounded-xl transition">Nhập Ca Thi</button>
                        ${isAdmin ? '<button data-preview class="bg-sky-100 hover:bg-sky-200 text-sky-900 font-extrabold text-xs px-3.5 py-2 rounded-xl transition">Xem trước đề</button>' : ''}
                    </div>
                `;
                card.querySelector('[data-join]').onclick = () => this.openOfficialExamModal(s.title, s.round, s);
                const prevBtn = card.querySelector('[data-preview]');
                if (prevBtn) prevBtn.onclick = () => adminPanel.previewSessionByCode(s.code, s.grade, s.round);
                grid.appendChild(card);
            });
        } catch (err) {
            console.error(err);
        }
    }

    renderShop() {
        const grid = document.getElementById('shopItemsGrid');
        const equippedEl = document.getElementById('equippedItemsList');
        if (!grid) return;

        const equipped = storage.getEquippedItems();
        if (equippedEl) {
            equippedEl.textContent = equipped.length > 0 ? equipped.join(' · ') : 'Chưa trang bị phụ kiện nào';
        }

        grid.innerHTML = '';
        this.shopCatalog.forEach(item => {
            const owned = storage.hasItem(item.name);
            const isEquipped = equipped.includes(item.name);

            const card = document.createElement('div');
            card.className = 'bg-sky-50/70 rounded-2xl p-4 border border-sky-100 flex items-center justify-between gap-3';
            card.innerHTML = `
                <div class="flex items-center gap-3 min-w-0">
                    <div class="w-12 h-12 rounded-2xl bg-white border border-sky-100 flex items-center justify-center text-2xl shrink-0">${item.emoji}</div>
                    <div class="min-w-0">
                        <div class="font-extrabold text-sm text-[#1e3a5f] truncate">${item.name}</div>
                        <div class="text-xs text-slate-500 font-semibold line-clamp-1">${item.desc}</div>
                        <div class="text-xs font-extrabold text-amber-600 mt-0.5 tabular-nums">${owned ? 'Đã sở hữu' : `${item.price} xu`}</div>
                    </div>
                </div>
                <button class="px-3.5 py-2 rounded-xl font-extrabold text-xs whitespace-nowrap shrink-0 transition ${
                    owned
                        ? isEquipped
                            ? 'bg-emerald-500 hover:bg-emerald-600 text-white'
                            : 'bg-white hover:bg-sky-100 text-[#1e3a5f] border border-sky-200'
                        : 'bg-amber-400 hover:bg-amber-500 text-[#4a3008]'
                }">
                    ${owned ? (isEquipped ? 'Đang đeo' : 'Trang bị') : 'Mua'}
                </button>
            `;
            card.querySelector('button').onclick = () => {
                if (owned) {
                    storage.toggleEquipItem(item.name);
                    this.renderShop();
                    this.showToast(isEquipped ? `Đã tháo ${item.name}` : `Hổ Con đã đeo ${item.name}!`, 'info');
                } else {
                    this.buyItem(item.name, item.price);
                }
            };
            grid.appendChild(card);
        });
    }

    renderLeaderboardAndHistory() {
        const lb = document.getElementById('leaderboardList');
        const hist = document.getElementById('historyList');
        const myName = storage.getStudentName();
        const myStars = storage.getStars();
        const myLevel = storage.getLevel();

        if (lb) {
            const entries = [
                { name: 'MINH ANH', stars: 420, level: 5, grade: 5 },
                { name: 'GIA HUY', stars: 365, level: 4, grade: 5 },
                { name: 'KHÁNH LINH', stars: 310, level: 4, grade: 4 },
                { name: myName, stars: myStars, level: myLevel, grade: storage.getGrade(), isMe: true },
                { name: 'ĐỨC AN', stars: 195, level: 2, grade: 5 }
            ].sort((a, b) => b.stars - a.stars);

            lb.innerHTML = entries.map((e, i) => `
                <div class="flex items-center justify-between p-3.5 rounded-2xl border ${e.isMe ? 'bg-amber-50 border-amber-300' : 'bg-sky-50/50 border-sky-100'}">
                    <div class="flex items-center gap-3">
                        <span class="w-8 h-8 rounded-full flex items-center justify-center font-extrabold text-sm ${
                            i === 0 ? 'bg-amber-400 text-[#4a3008]' : i === 1 ? 'bg-slate-300 text-slate-800' : i === 2 ? 'bg-orange-300 text-orange-950' : 'bg-white text-slate-600 border border-slate-200'
                        }">${i + 1}</span>
                        <div>
                            <div class="font-extrabold text-sm text-[#1e3a5f]">${e.name} ${e.isMe ? '(Bạn)' : ''}</div>
                            <div class="text-xs text-slate-500 font-semibold">Lớp ${e.grade} · Lv. ${e.level}</div>
                        </div>
                    </div>
                    <div class="font-extrabold text-amber-600 text-sm tabular-nums">★ ${e.stars}</div>
                </div>
            `).join('');
        }

        if (hist) {
            const history = storage.getHistory();
            if (history.length === 0) {
                hist.innerHTML = `
                    <div class="text-center py-10 bg-sky-50/60 rounded-2xl border border-dashed border-sky-200 space-y-2">
                        <p class="font-extrabold text-[#1e3a5f]">Chưa có lượt làm bài nào</p>
                        <p class="text-xs text-slate-500 font-semibold">Quay lại Bản Đồ và thử sức cùng Hổ Con nhé!</p>
                        <button onclick="app.switchTab('map')" class="mt-2 bg-amber-400 hover:bg-amber-500 text-[#4a3008] font-extrabold text-xs px-4 py-2 rounded-full transition">Về Bản Đồ</button>
                    </div>
                `;
            } else {
                hist.innerHTML = history.slice(0, 12).map(h => `
                    <div class="flex items-center justify-between p-3.5 rounded-2xl bg-sky-50/50 border border-sky-100 gap-3">
                        <div>
                            <div class="font-extrabold text-sm text-[#1e3a5f]">${h.roundLabel || 'Vòng Ôn Luyện'}</div>
                            <div class="text-xs text-slate-500 font-semibold">${h.date} · Đúng ${h.correctCount}/${h.total} · ${h.timeStr}</div>
                        </div>
                        <div class="text-right shrink-0">
                            <div class="font-extrabold text-amber-600 text-sm tabular-nums">${h.score} điểm</div>
                            <div class="text-[11px] font-bold text-emerald-700">${h.rankingTitle}</div>
                        </div>
                    </div>
                `).join('');
            }
        }
    }

    refreshAllViews() {
        this.updateHeaderStats();
        this.renderGradePopover();
        this.renderFullMap();
        this.renderGrades();
        this.renderPracticeStages();
        this.renderOfficialExams();
        this.renderShop();
        this.renderLeaderboardAndHistory();
    }

    handleRoundClick(round, isUnlocked) {
        if (this.isAccountLocked()) return;
        if (isUnlocked) {
            this.openConfigModal(round, false);
        } else {
            this.openVipModal(round);
        }
    }

    openVipModal(round) {
        this.selectedRound = round;
        this.openAuthModal('login');
    }

    closeVipModal() {
        const modal = document.getElementById('vipModal');
        if (modal) {
            modal.classList.add('hidden');
            modal.classList.remove('flex');
        }
    }

    verifyVipCode() {
        const code = (document.getElementById('vipCodeInput')?.value || '').trim().toUpperCase();
        if (code === 'OLY2025' || code === 'VIP') {
            storage.unlockAllVip();
            this.closeVipModal();
            this.refreshAllViews();
            this.showToast('Mở khóa thành công toàn bộ 20 vòng ôn luyện!', 'success');
        } else {
            this.showToast('Mã VIP chưa đúng. Hãy thử mã OLY2025 nhé!', 'error');
        }
    }

    openConfigModal(round, isOfficial) {
        this.selectedRound = round;
        this.isOfficialExam = isOfficial;
        const modal = document.getElementById('configModal');
        const title = document.getElementById('configModalTitle');
        const optionsContainer = document.getElementById('questionCountOptions');
        if (!modal || !optionsContainer) return;

        const grade = storage.getGrade();
        const stage = questionManager.getStageForRound(round);
        if (title) title.textContent = `Lớp ${grade} - Vòng ${round} (${stage.name})`;
        optionsContainer.innerHTML = '';

        const counts = grade === 1 ? [30, 100] : [10, 30, 50, 100];
        counts.forEach(count => {
            const btn = document.createElement('button');
            btn.className = 'bg-sky-50 hover:bg-amber-400 hover:text-[#4a3008] text-[#1e3a5f] font-extrabold py-3 rounded-2xl border-2 border-sky-200 hover:border-amber-500 transition';
            btn.textContent = `${count} Câu hỏi`;
            btn.onclick = () => {
                this.closeConfigModal();
                this.startExamSession(round, count, false);
            };
            optionsContainer.appendChild(btn);
        });

        modal.classList.remove('hidden');
        modal.classList.add('flex');
    }

    closeConfigModal() {
        const modal = document.getElementById('configModal');
        if (modal) {
            modal.classList.add('hidden');
            modal.classList.remove('flex');
        }
    }

    openOfficialExamModal(examTitle, round = 20, prefillSession = null) {
        if (this.isAccountLocked()) return;
        this.pendingOfficialExamTitle = examTitle;
        this.pendingOfficialSession = prefillSession;
        this.selectedRound = prefillSession?.round || round;
        const heading = document.getElementById('officialModalHeading');
        const nameInput = document.getElementById('examStudentName');
        const classInput = document.getElementById('examStudentClass');
        const codeInput = document.getElementById('examSessionCode');
        if (heading) heading.querySelector('span').textContent = examTitle;
        if (nameInput && !nameInput.value) nameInput.value = storage.getStudentName();
        if (classInput && !classInput.value) classInput.value = `${prefillSession?.grade || storage.getGrade()}A`;
        if (codeInput && prefillSession?.code) codeInput.value = prefillSession.code;

        const previewBtn = document.getElementById('officialPreviewExamBtn');
        if (previewBtn) {
            previewBtn.classList.toggle('hidden', !window.firebaseService?.isAdmin);
        }

        const modal = document.getElementById('officialExamModal');
        if (modal) {
            modal.classList.remove('hidden');
            modal.classList.add('flex');
        }
        if (window.lucide) lucide.createIcons();
    }

    closeOfficialExamModal() {
        const modal = document.getElementById('officialExamModal');
        if (modal) {
            modal.classList.add('hidden');
            modal.classList.remove('flex');
        }
    }

    async startOfficialExam() {
        if (this.isAccountLocked()) return;
        const name = (document.getElementById('examStudentName')?.value || '').trim();
        const studentClass = (document.getElementById('examStudentClass')?.value || '').trim();
        const school = (document.getElementById('examStudentSchool')?.value || '').trim();
        const sessionCode = (document.getElementById('examSessionCode')?.value || '').trim().toUpperCase();

        if (!name || !studentClass || !school || !sessionCode) {
            this.showToast('Vui lòng điền đầy đủ họ tên, lớp, trường và mã ca thi!', 'warning');
            return;
        }

        let session = null;
        try {
            session = await window.firebaseService?.getExamSessionByCode(sessionCode);
        } catch (err) {
            console.error(err);
        }

        if (session) {
            const st = adminPanel.getSessionStatus(session);
            if (!session.isActive) {
                this.showToast(`Ca thi ${session.code} hiện đang tạm dừng.`, 'warning');
                return;
            }
            if (st.key === 'upcoming' && !window.firebaseService?.isAdmin) {
                this.showToast(`Ca thi ${session.code} chưa mở. Giờ mở: ${adminPanel.formatDateTime(session.startTime)}`, 'warning');
                return;
            }
            if (st.key === 'ended' && !window.firebaseService?.isAdmin) {
                this.showToast(`Ca thi ${session.code} đã kết thúc lúc ${adminPanel.formatDateTime(session.endTime)}.`, 'error');
                return;
            }
        }

        const targetGrade = session?.grade || storage.getGrade();
        const targetRound = session?.round || this.selectedRound || 20;
        const targetCount = session?.questionCount || 30;
        const targetDuration = session?.durationMinutes || 30;
        const targetTitle = session?.title || this.pendingOfficialExamTitle || 'Chinh Phục Đỉnh Cao (Quốc Gia)';

        this.closeOfficialExamModal();
        this.startExamSession(targetRound, targetCount, true, {
            name,
            studentClass,
            school,
            sessionCode,
            examTitle: targetTitle
        }, targetDuration, targetGrade);
    }

    async startExamSession(round, count, isOfficial, examInfo = {}, durationMinutes = 30, overrideGrade = null) {
        const grade = overrideGrade || storage.getGrade();
        const questions = await questionManager.loadQuestions(grade, round, count);
        examEngine.startExam(questions, isOfficial, examInfo, round, grade, durationMinutes);
        this.matchingSelection = null;

        ['mapView', 'practiceView', 'officialView', 'shopView', 'rankView', 'adminView', 'resultsView'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.classList.add('hidden');
        });
        document.getElementById('examView')?.classList.remove('hidden');

        const gradeTitle = document.getElementById('examGradeTitle');
        if (gradeTitle) {
            gradeTitle.textContent = isOfficial && examInfo.examTitle
                ? `Lớp ${grade} - Vòng ${round} · ${examInfo.examTitle}`
                : `Lớp ${grade} - Vòng ${round}`;
        }

        this.renderCurrentQuestion();
        this.renderPalette();
    }

    renderCurrentQuestion() {
        const area = document.getElementById('questionContentArea');
        const q = examEngine.questions[examEngine.currentIndex];
        if (!area || !q) return;

        const answeredCount = examEngine.questions.filter(x => examEngine.isQuestionAnswered(x)).length;
        document.getElementById('answeredCountBadge').textContent = `${answeredCount}/${examEngine.questions.length}`;
        document.getElementById('currentScoreDisplay').textContent = `${answeredCount * 50}`;

        const typeLabels = {
            mc: 'Trắc nghiệm',
            listening: 'Nghe hiểu',
            unscramble: 'Sắp xếp câu (SX)',
            sx: 'Sắp xếp câu (SX)',
            SX: 'Sắp xếp câu (SX)',
            fill: 'Điền khuyết',
            matching: 'Nối cặp từ (NOI)',
            NOI: 'Nối cặp từ (NOI)'
        };
        const isMatching = q.type === 'matching' || String(q.type || '').toUpperCase() === 'NOI';
        const isArrange = examEngine.isArrangeType(q.type);

        let html = `
            <div class="space-y-4">
                <div class="flex items-center justify-between text-xs font-extrabold">
                    <span class="text-sky-700">Câu ${examEngine.currentIndex + 1} / ${examEngine.questions.length}</span>
                    <span class="text-slate-400">${typeLabels[q.type] || q.type}</span>
                </div>
                <h3 class="text-lg sm:text-xl font-extrabold text-[#1e3a5f] leading-relaxed">${q.question}</h3>
        `;

        if (q.audioText) {
            const safeAudio = q.audioText.replace(/'/g, "\\'");
            html += `
                <div class="flex items-center gap-3 bg-sky-50 p-4 rounded-2xl border border-sky-200">
                    <button onclick="audioManager.speak('${safeAudio}')" class="bg-sky-500 hover:bg-sky-600 text-white px-4 py-2.5 rounded-xl font-extrabold text-xs shadow-xs transition flex items-center gap-2 shrink-0">
                        <i data-lucide="volume-2" class="w-4 h-4"></i>
                        <span>Nghe phát âm</span>
                    </button>
                    <span class="text-xs text-sky-900 font-semibold">Bấm nút để nghe từ vựng hoặc câu hội thoại.</span>
                </div>
            `;
        }

        if (q.type === 'mc' || q.type === 'listening') {
            html += `<div class="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">`;
            q.options.forEach((opt, idx) => {
                const isSelected = q.userAnswer === idx;
                html += `
                    <button onclick="app.selectOption(${idx})" class="p-4 rounded-2xl border-2 text-left font-bold transition flex items-center gap-3 ${
                        isSelected
                            ? 'bg-amber-400 text-[#4a3008] border-amber-500 shadow-sm'
                            : 'bg-sky-50/50 hover:bg-sky-50 text-[#1e3a5f] border-sky-200'
                    }">
                        <span class="w-8 h-8 rounded-xl ${isSelected ? 'bg-white/80 text-[#4a3008]' : 'bg-white text-sky-700 border border-sky-200'} flex items-center justify-center font-extrabold text-sm shrink-0">${String.fromCharCode(65 + idx)}</span>
                        <span>${opt}</span>
                    </button>
                `;
            });
            html += `</div>`;
        } else if (isArrange) {
            html += this.buildArrangeBoardHtml(q);
        } else if (q.type === 'fill') {
            const safeVal = String(q.userAnswer || '').replace(/"/g, '&quot;');
            html += `
                <div class="pt-2">
                    <input type="text" id="textAnswerInput" value="${safeVal}" oninput="app.selectTextAnswer(this.value)" placeholder="Nhập câu trả lời của bé tại đây..." class="w-full px-4 py-3.5 rounded-2xl border-2 border-sky-200 focus:outline-none focus:border-sky-500 font-bold text-[#1e3a5f]">
                </div>
            `;
        } else if (isMatching) {
            html += this.buildMatchingBoardHtml(q);
        }

        html += `</div>`;
        area.innerHTML = html;

        const btnFlag = document.getElementById('btnFlag');
        if (btnFlag) {
            btnFlag.className = q.isFlagged
                ? 'flex items-center gap-1.5 bg-amber-400 text-[#4a3008] px-4 py-2.5 rounded-2xl font-extrabold text-sm shadow-xs transition'
                : 'flex items-center gap-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 px-4 py-2.5 rounded-2xl font-extrabold text-sm border border-amber-200 transition';
        }

        if (isMatching) {
            requestAnimationFrame(() => this.drawMatchingLines());
        }
        if (window.lucide) lucide.createIcons();
    }

    getMatchPairStyle(slotIdx) {
        const palettes = [
            { card: 'bg-emerald-50 border-emerald-400 text-emerald-900', badge: 'bg-emerald-500 text-white', stroke: '#10b981' },
            { card: 'bg-sky-50 border-sky-400 text-sky-900', badge: 'bg-sky-500 text-white', stroke: '#0ea5e9' },
            { card: 'bg-purple-50 border-purple-400 text-purple-900', badge: 'bg-purple-500 text-white', stroke: '#a855f7' },
            { card: 'bg-amber-50 border-amber-400 text-amber-950', badge: 'bg-amber-500 text-white', stroke: '#f59e0b' },
            { card: 'bg-rose-50 border-rose-400 text-rose-900', badge: 'bg-rose-500 text-white', stroke: '#f43f5e' },
            { card: 'bg-teal-50 border-teal-400 text-teal-900', badge: 'bg-teal-500 text-white', stroke: '#14b8a6' }
        ];
        return palettes[slotIdx % palettes.length];
    }

    buildMatchingBoardHtml(q) {
        const pairs = Array.isArray(q.pairs) ? q.pairs : [];
        if (!Array.isArray(q.rightItems) || q.rightItems.length !== pairs.length) {
            q.rightItems = questionManager.shuffleRightItems(pairs, q.id || 1);
        }
        const userMap = (q.userAnswer && typeof q.userAnswer === 'object') ? q.userAnswer : {};
        const matchedCount = Object.keys(userMap).length;
        const escape = (s) => (typeof adminPanel !== 'undefined' ? adminPanel.escapeHtml(s) : String(s ?? ''));

        const leftCards = pairs.map((p, lIdx) => {
            const isMatched = userMap[lIdx] !== undefined;
            const isSelected = this.matchingSelection?.side === 'left' && this.matchingSelection?.idx === lIdx;
            const style = isMatched ? this.getMatchPairStyle(lIdx) : null;
            const cardCls = isSelected
                ? 'bg-amber-100 border-amber-500 text-[#4a3008] ring-2 ring-amber-300 shadow-sm'
                : isMatched
                    ? style.card
                    : 'bg-white hover:bg-sky-50/70 border-sky-200 text-[#1e3a5f]';
            const dotCls = isSelected ? 'bg-amber-500 border-white' : isMatched ? `${style.badge} border-white` : 'bg-sky-200 border-white';
            return `
                <button type="button" data-match-left="${lIdx}" onclick="app.selectMatchingCard('left', ${lIdx})" class="relative z-10 w-full min-h-[54px] px-3 sm:px-4 py-3 pr-5 rounded-2xl border-2 text-left font-extrabold text-xs sm:text-sm transition flex items-center justify-between gap-2 ${cardCls}">
                    <span class="break-words leading-snug">${escape(p.en)}</span>
                    ${isMatched ? `<span class="w-5 h-5 rounded-full text-[10px] font-extrabold flex items-center justify-center shrink-0 ${style.badge}">${lIdx + 1}</span>` : ''}
                    <span data-dot-left="${lIdx}" class="w-3.5 h-3.5 rounded-full border-2 absolute -right-2 top-1/2 -translate-y-1/2 ${dotCls}"></span>
                </button>
            `;
        }).join('');

        const rightCards = q.rightItems.map((text, rIdx) => {
            const matchedLeftKey = Object.keys(userMap).find(k => userMap[k] === text);
            const isMatched = matchedLeftKey !== undefined;
            const leftIdxNum = isMatched ? Number(matchedLeftKey) : -1;
            const isSelected = this.matchingSelection?.side === 'right' && this.matchingSelection?.idx === rIdx;
            const style = isMatched ? this.getMatchPairStyle(leftIdxNum) : null;
            const cardCls = isSelected
                ? 'bg-amber-100 border-amber-500 text-[#4a3008] ring-2 ring-amber-300 shadow-sm'
                : isMatched
                    ? style.card
                    : 'bg-white hover:bg-sky-50/70 border-sky-200 text-[#1e3a5f]';
            const dotCls = isSelected ? 'bg-amber-500 border-white' : isMatched ? `${style.badge} border-white` : 'bg-sky-200 border-white';
            return `
                <button type="button" data-match-right="${rIdx}" onclick="app.selectMatchingCard('right', ${rIdx})" class="relative z-10 w-full min-h-[54px] px-3 sm:px-4 py-3 pl-5 rounded-2xl border-2 text-left font-extrabold text-xs sm:text-sm transition flex items-center justify-between gap-2 ${cardCls}">
                    <span data-dot-right="${rIdx}" class="w-3.5 h-3.5 rounded-full border-2 absolute -left-2 top-1/2 -translate-y-1/2 ${dotCls}"></span>
                    <span class="break-words leading-snug">${escape(text)}</span>
                    ${isMatched ? `<span class="w-5 h-5 rounded-full text-[10px] font-extrabold flex items-center justify-center shrink-0 ${style.badge}">${leftIdxNum + 1}</span>` : ''}
                </button>
            `;
        }).join('');

        return `
            <div class="space-y-3 pt-1">
                <div class="flex flex-wrap items-center justify-between gap-2 text-xs bg-[#fffcf5] border border-[#eadcc2] px-3.5 py-2 rounded-2xl">
                    <span class="font-bold text-[#6e4b1f]">Chạm 1 thẻ cột trái rồi chạm thẻ tương ứng cột phải để nối (${matchedCount}/${pairs.length} cặp)</span>
                    ${matchedCount > 0 ? '<button type="button" onclick="app.clearMatchingCurrent()" class="text-rose-600 hover:underline font-extrabold">Nối lại</button>' : ''}
                </div>
                <div id="matchingBoard" class="relative grid grid-cols-2 gap-7 sm:gap-14 items-start py-1">
                    <svg id="matchingLinesSvg" class="absolute inset-0 w-full h-full pointer-events-none z-0"></svg>
                    <div class="space-y-3">
                        <div class="text-[11px] font-extrabold uppercase tracking-wider text-sky-700 px-1">Cột A</div>
                        ${leftCards}
                    </div>
                    <div class="space-y-3">
                        <div class="text-[11px] font-extrabold uppercase tracking-wider text-amber-700 px-1">Cột B</div>
                        ${rightCards}
                    </div>
                </div>
            </div>
        `;
    }

    selectMatchingCard(side, idx) {
        const q = examEngine.questions[examEngine.currentIndex];
        if (!q || !Array.isArray(q.pairs)) return;
        const userMap = (q.userAnswer && typeof q.userAnswer === 'object') ? { ...q.userAnswer } : {};

        if (!this.matchingSelection) {
            if (side === 'left' && userMap[idx] !== undefined) {
                delete userMap[idx];
                examEngine.recordAnswer(examEngine.currentIndex, Object.keys(userMap).length ? userMap : null);
                this.renderCurrentQuestion();
                this.renderPalette();
                return;
            }
            if (side === 'right') {
                const rightText = q.rightItems[idx];
                const existingKey = Object.keys(userMap).find(k => userMap[k] === rightText);
                if (existingKey !== undefined) {
                    delete userMap[existingKey];
                    examEngine.recordAnswer(examEngine.currentIndex, Object.keys(userMap).length ? userMap : null);
                    this.renderCurrentQuestion();
                    this.renderPalette();
                    return;
                }
            }
            this.matchingSelection = { side, idx };
            this.renderCurrentQuestion();
            return;
        }

        if (this.matchingSelection.side === side) {
            this.matchingSelection = this.matchingSelection.idx === idx ? null : { side, idx };
            this.renderCurrentQuestion();
            return;
        }

        const leftIdx = side === 'left' ? idx : this.matchingSelection.idx;
        const rightIdx = side === 'right' ? idx : this.matchingSelection.idx;
        const rightText = q.rightItems[rightIdx];

        Object.keys(userMap).forEach(k => {
            if (userMap[k] === rightText) delete userMap[k];
        });
        userMap[leftIdx] = rightText;
        this.matchingSelection = null;

        examEngine.recordAnswer(examEngine.currentIndex, userMap);
        audioManager.playCorrect();
        this.renderCurrentQuestion();
        this.renderPalette();
    }

    clearMatchingCurrent() {
        this.matchingSelection = null;
        examEngine.recordAnswer(examEngine.currentIndex, null);
        this.renderCurrentQuestion();
        this.renderPalette();
    }

    drawMatchingLines() {
        const board = document.getElementById('matchingBoard');
        const svg = document.getElementById('matchingLinesSvg');
        const q = examEngine.questions[examEngine.currentIndex];
        if (!board || !svg || !q || !q.userAnswer || typeof q.userAnswer !== 'object') {
            if (svg) svg.innerHTML = '';
            return;
        }

        const boardRect = board.getBoundingClientRect();
        if (!boardRect.width || !boardRect.height) return;

        svg.setAttribute('viewBox', `0 0 ${boardRect.width} ${boardRect.height}`);
        const paths = [];

        Object.entries(q.userAnswer).forEach(([leftKey, rightText]) => {
            const lIdx = Number(leftKey);
            const rIdx = (q.rightItems || []).indexOf(rightText);
            if (rIdx < 0) return;

            const leftDot = board.querySelector(`[data-dot-left="${lIdx}"]`);
            const rightDot = board.querySelector(`[data-dot-right="${rIdx}"]`);
            if (!leftDot || !rightDot) return;

            const lRect = leftDot.getBoundingClientRect();
            const rRect = rightDot.getBoundingClientRect();
            const x1 = lRect.left + lRect.width / 2 - boardRect.left;
            const y1 = lRect.top + lRect.height / 2 - boardRect.top;
            const x2 = rRect.left + rRect.width / 2 - boardRect.left;
            const y2 = rRect.top + rRect.height / 2 - boardRect.top;
            const cx = (x1 + x2) / 2;
            const stroke = this.getMatchPairStyle(lIdx).stroke;

            paths.push(`<path d="M ${x1} ${y1} C ${cx} ${y1}, ${cx} ${y2}, ${x2} ${y2}" fill="none" stroke="${stroke}" stroke-width="3" stroke-linecap="round" opacity="0.88"/>`);
        });

        svg.innerHTML = paths.join('');
    }

    buildArrangeBoardHtml(q) {
        if (!Array.isArray(q.arrangeTokens) || !q.arrangeTokens.length) {
            const extracted = questionManager.extractArrangeData(q, q.question, q.correctAnswer, q.id || 1);
            q.arrangeTokens = extracted.tokens;
            q.arrangeJoinChar = extracted.joinChar;
        }
        if (!Array.isArray(q.arrangeSelected)) {
            q.arrangeSelected = [];
        }

        const tokens = q.arrangeTokens;
        const selected = q.arrangeSelected;
        const selectedSet = new Set(selected);
        const escape = (s) => (typeof adminPanel !== 'undefined' ? adminPanel.escapeHtml(s) : String(s ?? ''));

        const answerCards = selected.length
            ? selected.map((tokenIdx, posIdx) => `
                <button type="button" onclick="app.removeArrangeToken(${posIdx})" class="inline-flex items-center gap-1.5 bg-amber-100 hover:bg-amber-200/80 border-2 border-amber-400 border-b-4 text-[#4a3008] font-extrabold text-sm sm:text-base px-3.5 py-2 rounded-xl shadow-xs active:translate-y-0.5 transition">
                    <span>${escape(tokens[tokenIdx])}</span>
                    <span class="text-[10px] text-amber-700/70 font-black">×</span>
                </button>
            `).join('')
            : `<span class="text-xs sm:text-sm font-bold text-slate-400 select-none">Chạm vào các thẻ bên dưới để xếp thành câu tại đây...</span>`;

        const bankCards = tokens.map((word, tokenIdx) => {
            const isUsed = selectedSet.has(tokenIdx);
            return `
                <button type="button" ${isUsed ? 'disabled' : `onclick="app.pickArrangeToken(${tokenIdx})"`} class="font-extrabold text-sm sm:text-base px-3.5 py-2 rounded-xl border-2 transition ${
                    isUsed
                        ? 'bg-slate-100 border-dashed border-slate-300 text-transparent select-none cursor-default'
                        : 'bg-white hover:bg-sky-50 border-sky-200 border-b-4 text-[#1e3a5f] shadow-xs active:translate-y-0.5'
                }">
                    ${escape(word)}
                </button>
            `;
        }).join('');

        return `
            <div class="space-y-3.5 pt-1">
                <div class="flex flex-wrap items-center justify-between gap-2 text-xs bg-[#fffcf5] border border-[#eadcc2] px-3.5 py-2 rounded-2xl">
                    <span class="font-bold text-[#6e4b1f]">Chạm thẻ bên dưới để đưa lên ô trống (${selected.length}/${tokens.length} thẻ)</span>
                    ${selected.length > 0 ? '<button type="button" onclick="app.clearArrangeCurrent()" class="text-rose-600 hover:underline font-extrabold">Xếp lại</button>' : ''}
                </div>
                <div class="min-h-[82px] bg-[#f8fcff] border-2 border-dashed border-sky-300 rounded-2xl p-3.5 flex flex-wrap items-center gap-2.5">
                    ${answerCards}
                </div>
                <div class="space-y-2">
                    <div class="text-[11px] font-extrabold uppercase tracking-wider text-sky-700 px-1">Kho thẻ từ</div>
                    <div class="flex flex-wrap gap-2.5">
                        ${bankCards}
                    </div>
                </div>
            </div>
        `;
    }

    syncArrangeAnswer(q) {
        const joinChar = q.arrangeJoinChar !== undefined ? q.arrangeJoinChar : ' ';
        const parts = (q.arrangeSelected || []).map(i => q.arrangeTokens[i]);
        const assembled = parts.length ? parts.join(joinChar).replace(/\s+([?.!,;:])/g, '$1') : null;
        examEngine.recordAnswer(examEngine.currentIndex, assembled);
    }

    pickArrangeToken(tokenIdx) {
        const q = examEngine.questions[examEngine.currentIndex];
        if (!q || !Array.isArray(q.arrangeTokens)) return;
        if (!Array.isArray(q.arrangeSelected)) q.arrangeSelected = [];
        if (q.arrangeSelected.includes(tokenIdx)) return;

        q.arrangeSelected.push(tokenIdx);
        this.syncArrangeAnswer(q);
        audioManager.playCorrect();
        this.renderCurrentQuestion();
        this.renderPalette();
    }

    removeArrangeToken(posIdx) {
        const q = examEngine.questions[examEngine.currentIndex];
        if (!q || !Array.isArray(q.arrangeSelected)) return;
        q.arrangeSelected.splice(posIdx, 1);
        this.syncArrangeAnswer(q);
        this.renderCurrentQuestion();
        this.renderPalette();
    }

    clearArrangeCurrent() {
        const q = examEngine.questions[examEngine.currentIndex];
        if (!q) return;
        q.arrangeSelected = [];
        this.syncArrangeAnswer(q);
        this.renderCurrentQuestion();
        this.renderPalette();
    }

    selectOption(idx) {
        examEngine.recordAnswer(examEngine.currentIndex, idx);
        audioManager.playCorrect();
        this.renderCurrentQuestion();
        this.renderPalette();
    }

    selectTextAnswer(val) {
        examEngine.recordAnswer(examEngine.currentIndex, val);
        this.renderPalette();
    }

    prevQuestion() {
        if (examEngine.currentIndex > 0) {
            this.matchingSelection = null;
            examEngine.currentIndex--;
            this.renderCurrentQuestion();
            this.renderPalette();
        }
    }

    nextQuestion() {
        if (examEngine.currentIndex < examEngine.questions.length - 1) {
            this.matchingSelection = null;
            examEngine.currentIndex++;
            this.renderCurrentQuestion();
            this.renderPalette();
        }
    }

    toggleFlagCurrent() {
        examEngine.toggleFlag(examEngine.currentIndex);
        this.renderCurrentQuestion();
        this.renderPalette();
    }

    renderPalette() {
        const grid = document.getElementById('paletteGrid');
        if (!grid) return;
        grid.innerHTML = '';

        examEngine.questions.forEach((q, idx) => {
            const btn = document.createElement('button');
            const isCurrent = idx === examEngine.currentIndex;
            const isAnswered = examEngine.isQuestionAnswered(q);
            const isFlagged = q.isFlagged;

            let bgClass = 'bg-slate-100 text-slate-700 border border-slate-200';
            if (isAnswered) bgClass = 'bg-emerald-500 text-white font-extrabold';
            if (isFlagged) bgClass = 'bg-amber-400 text-[#4a3008] font-extrabold';
            if (isCurrent) bgClass += ' ring-2 ring-sky-500 ring-offset-2';

            btn.className = `w-10 h-10 rounded-xl font-bold text-xs exam-palette-btn flex items-center justify-center ${bgClass}`;
            btn.textContent = idx + 1;
            btn.onclick = () => {
                this.matchingSelection = null;
                examEngine.currentIndex = idx;
                this.renderCurrentQuestion();
                this.renderPalette();
            };
            grid.appendChild(btn);
        });
    }

    openConfirmModal(title, message, onConfirm) {
        document.getElementById('confirmTitle').textContent = title;
        document.getElementById('confirmMessage').textContent = message;
        this.confirmCallback = onConfirm;
        const actionBtn = document.getElementById('confirmActionBtn');
        actionBtn.onclick = () => {
            const cb = this.confirmCallback;
            this.closeConfirmModal();
            if (cb) cb();
        };
        const modal = document.getElementById('confirmModal');
        modal.classList.remove('hidden');
        modal.classList.add('flex');
    }

    closeConfirmModal() {
        const modal = document.getElementById('confirmModal');
        modal.classList.add('hidden');
        modal.classList.remove('flex');
        this.confirmCallback = null;
    }

    confirmExitExam() {
        this.openConfirmModal(
            'Thoát bài làm?',
            'Tiến độ lượt làm bài hiện tại sẽ không được lưu. Bạn có muốn quay về bản đồ không?',
            () => {
                examEngine.stopTimer();
                this.showHome();
            }
        );
    }

    confirmSubmitExam() {
        const total = examEngine.questions.length;
        const answered = examEngine.questions.filter(q => examEngine.isQuestionAnswered(q)).length;
        const remaining = Math.max(0, total - answered);
        if (remaining > 0) {
            this.openConfirmModal(
                'Chưa làm xong hết câu hỏi!',
                `Bé mới trả lời ${answered}/${total} câu (còn ${remaining} câu chưa làm). Bé có chắc chắn muốn nộp bài ngay không?`,
                () => examEngine.submitExam(false)
            );
            return;
        }
        this.openConfirmModal(
            'Nộp bài ngay?',
            'Bé đã hoàn thành tất cả các câu hỏi! Hổ Con sẽ chấm điểm, cộng sao và thưởng xu ngay sau khi bé nộp bài.',
            () => examEngine.submitExam(false)
        );
    }

    showResults(results) {
        document.getElementById('examView')?.classList.add('hidden');
        document.getElementById('resultsView')?.classList.remove('hidden');

        document.getElementById('resultRankingTitle').textContent = results.rankingTitle;
        document.getElementById('resultRewardsText').textContent = `+${results.earnedStars} sao · +${results.earnedCoins} xu thưởng`;
        document.getElementById('resTotalScore').textContent = results.score;
        document.getElementById('resCorrectCount').textContent = `${results.correctCount}/${results.total}`;
        document.getElementById('resTimeTaken').textContent = results.timeStr;

        const certBox = document.getElementById('certificateBox');
        const certArea = document.getElementById('certificateRenderArea');
        if (results.isOfficial && results.examInfo) {
            certBox.classList.remove('hidden');
            if (certArea && typeof adminPanel !== 'undefined') {
                certArea.innerHTML = adminPanel.renderCertificateHtml(
                    window.firebaseService?.certificateTemplate,
                    {
                        name: results.examInfo.name,
                        studentClass: results.examInfo.studentClass,
                        school: results.examInfo.school,
                        rankingTitle: results.rankingTitle,
                        score: results.score,
                        examTitle: results.examInfo.examTitle
                    }
                );
            }
        } else {
            certBox.classList.add('hidden');
        }

        this.refreshAllViews();
        if (window.lucide) lucide.createIcons();
        if (window.confetti) {
            confetti({ particleCount: 110, spread: 75, origin: { y: 0.6 } });
        }
    }

    showHome() {
        this.refreshAllViews();
        this.switchTab('map');
    }

    openProfileModal() {
        this.pendingProfileGrade = storage.getGrade();
        document.getElementById('profileNameInput').value = storage.getStudentName();
        document.getElementById('profileLevelSummary').textContent = `Cấp độ ${storage.getLevel()} · ${storage.getStars()} Sao`;
        document.getElementById('profileGradeSummary').textContent = `Đang học Khối Lớp ${this.pendingProfileGrade}`;
        this.renderProfileGradeGrid();

        const modal = document.getElementById('profileModal');
        modal.classList.remove('hidden');
        modal.classList.add('flex');
    }

    renderProfileGradeGrid() {
        const grid = document.getElementById('profileGradeGrid');
        if (!grid) return;
        grid.innerHTML = '';
        for (let g = 1; g <= 12; g++) {
            const btn = document.createElement('button');
            const active = g === this.pendingProfileGrade;
            btn.className = `py-2 rounded-xl text-xs font-extrabold transition ${
                active ? 'bg-amber-400 text-[#4a3008]' : 'bg-sky-50 hover:bg-sky-100 text-[#1e3a5f]'
            }`;
            btn.textContent = `Lớp ${g}`;
            btn.onclick = () => {
                this.pendingProfileGrade = g;
                document.getElementById('profileGradeSummary').textContent = `Đang học Khối Lớp ${g}`;
                this.renderProfileGradeGrid();
            };
            grid.appendChild(btn);
        }
    }

    saveProfile() {
        const newName = document.getElementById('profileNameInput')?.value || '';
        storage.setStudentName(newName);
        storage.setGrade(this.pendingProfileGrade);
        if (window.firebaseService?.user && !window.firebaseService.profile?.isLocked) {
            window.firebaseService.syncStudentProgress({
                displayName: storage.getStudentName(),
                grade: storage.getGrade(),
                stars: storage.getStars(),
                coins: storage.getCoins()
            }).catch(() => {});
        }
        this.closeProfileModal();
        this.refreshAllViews();
        this.showToast('Đã cập nhật hồ sơ học sinh!', 'success');
    }

    closeProfileModal() {
        const modal = document.getElementById('profileModal');
        modal.classList.add('hidden');
        modal.classList.remove('flex');
    }

    buyItem(itemName, price) {
        if (storage.deductCoins(price)) {
            storage.addToInventory(itemName);
            storage.toggleEquipItem(itemName);
            this.updateHeaderStats();
            this.renderShop();
            audioManager.playVictory();
            this.showToast(`Đã mua và trang bị "${itemName}" cho Hổ Con!`, 'success');
        } else {
            this.showToast('Bạn chưa đủ xu! Hãy hoàn thành thêm vòng học nhé.', 'warning');
        }
    }

    openReviewModal() {
        const list = document.getElementById('reviewListContainer');
        if (!list) return;

        list.innerHTML = examEngine.questions.map((q, idx) => {
            let userText = 'Chưa trả lời';
            let correctText = '';
            let isCorrect = false;

            if (q.type === 'mc' || q.type === 'listening') {
                correctText = q.options[q.correctIndex];
                if (q.userAnswer !== null && q.options[q.userAnswer] !== undefined) {
                    userText = q.options[q.userAnswer];
                    isCorrect = q.userAnswer === q.correctIndex;
                }
            } else if (examEngine.isArrangeType(q.type)) {
                correctText = q.correctAnswer;
                if (q.userAnswer) {
                    userText = q.userAnswer;
                    isCorrect = examEngine.isArrangeCorrect(q);
                }
            } else if (q.type === 'fill') {
                correctText = q.correctAnswer;
                if (q.userAnswer) {
                    userText = q.userAnswer;
                    isCorrect = q.userAnswer.trim().toLowerCase() === String(q.correctAnswer || '').trim().toLowerCase();
                }
            } else if (q.type === 'matching' || String(q.type || '').toUpperCase() === 'NOI') {
                correctText = q.pairs.map(p => `${p.en} = ${p.vi}`).join(', ');
                if (q.userAnswer && typeof q.userAnswer === 'object' && Object.keys(q.userAnswer).length > 0) {
                    userText = q.pairs.map((p, i) => `${p.en} → ${q.userAnswer[i] || '(chưa nối)'}`).join(', ');
                    isCorrect = examEngine.isMatchingCorrect(q);
                }
            }

            return `
                <div class="p-4 rounded-2xl border ${isCorrect ? 'bg-emerald-50/60 border-emerald-200' : 'bg-rose-50/60 border-rose-200'} space-y-1.5 text-sm">
                    <div class="font-extrabold text-[#1e3a5f]">Câu ${idx + 1}: ${q.question}</div>
                    <div class="text-xs font-bold ${isCorrect ? 'text-emerald-700' : 'text-rose-700'}">Trả lời của bé: ${userText}</div>
                    <div class="text-xs font-bold text-sky-800">Đáp án đúng: ${correctText}</div>
                    <div class="text-xs text-slate-600 font-semibold">Giải thích: ${q.explain}</div>
                </div>
            `;
        }).join('');

        const modal = document.getElementById('reviewModal');
        modal.classList.remove('hidden');
        modal.classList.add('flex');
    }

    closeReviewModal() {
        const modal = document.getElementById('reviewModal');
        modal.classList.add('hidden');
        modal.classList.remove('flex');
    }

    showToast(message, type = 'info') {
        const container = document.getElementById('toastContainer');
        if (!container) return;

        const styles = {
            success: 'bg-emerald-600 text-white',
            warning: 'bg-amber-500 text-white',
            error: 'bg-rose-600 text-white',
            info: 'bg-[#1e3a5f] text-white'
        };

        const toast = document.createElement('div');
        toast.className = `${styles[type] || styles.info} px-5 py-2.5 rounded-full shadow-lg font-extrabold text-xs sm:text-sm pointer-events-auto transition-opacity duration-200`;
        toast.textContent = message;
        container.appendChild(toast);

        setTimeout(() => {
            toast.style.opacity = '0';
            setTimeout(() => toast.remove(), 220);
        }, 2800);
    }
}

const app = new App();
