class App {
    constructor() {
        this.activeTab = 'map';
        this.mapChapterIndex = 0;
        this.selectedRound = null;
        this.isOfficialExam = false;
        this.pendingOfficialExamTitle = null;
        this.pendingProfileGrade = storage.getGrade();
        this.tigerMsgIndex = 0;
        this.confirmCallback = null;

        this.tigerMessages = [
            'Cùng chinh phục Tiếng Anh nào!',
            'Cố lên nhé! Đỉnh cúp vàng đang chờ bạn!',
            'Bấm vào vòng đang học để nhận sao và xu nhé!',
            'Hổ con tin bạn sẽ đạt điểm tuyệt đối!',
            'Ghé Cửa Hàng đổi xu lấy phụ kiện xinh nhé!'
        ];

        this.mapChapters = [
            { label: 'Vòng 1–5', rounds: [1, 2, 3, 4, 5] },
            { label: 'Vòng 6–10', rounds: [6, 7, 8, 9, 10] },
            { label: 'Vòng 11–15', rounds: [11, 12, 13, 14, 15] },
            { label: 'Vòng 16–18', rounds: [16, 17, 18] }
        ];

        this.nodeCoords = [
            { left: '24.5%', top: '82%' },
            { left: '40%', top: '75%' },
            { left: '56.5%', top: '67.5%' },
            { left: '57.5%', top: '56%' },
            { left: '44.5%', top: '49.5%' }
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
        this.renderMapChapters();
        this.renderGradePopover();
        this.renderMapNodes();
        this.renderGrades();
        this.renderPracticeStages();
        this.renderOfficialExams();
        this.renderShop();
        this.renderLeaderboardAndHistory();
        this.switchTab(this.activeTab);
        this.setupOutsideClickHandlers();
        if (window.lucide) lucide.createIcons();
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
    }

    updateHeaderStats() {
        const grade = storage.getGrade();
        const coins = storage.getCoins();
        const stars = storage.getStars();
        const level = storage.getLevel();
        const progress = storage.getLevelProgress();
        const name = storage.getStudentName();

        const setText = (id, val) => {
            const el = document.getElementById(id);
            if (el) el.textContent = val;
        };

        setText('coinDisplay', coins.toLocaleString('en-US'));
        setText('starDisplay', stars.toLocaleString('en-US'));
        setText('headerStudentName', name);
        setText('headerLevelText', `Lv. ${level}`);
        setText('mapGradeLabel', `Lớp ${grade}`);
        setText('shopCoinBalance', `Số dư: ${coins.toLocaleString('en-US')} xu`);

        const bar = document.getElementById('levelProgressBar');
        if (bar) bar.style.width = `${Math.max(15, progress)}%`;
    }

    switchTab(tab) {
        this.activeTab = tab;
        const views = {
            map: 'mapView',
            practice: 'practiceView',
            exam: 'officialView',
            shop: 'shopView',
            rank: 'rankView'
        };

        ['mapView', 'practiceView', 'officialView', 'shopView', 'rankView', 'examView', 'resultsView'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.classList.add('hidden');
        });

        const targetEl = document.getElementById(views[tab] || 'mapView');
        if (targetEl) targetEl.classList.remove('hidden');

        const navIds = {
            map: 'navMap',
            practice: 'navPractice',
            exam: 'navExam',
            shop: 'navShop',
            rank: 'navRank'
        };

        Object.entries(navIds).forEach(([key, id]) => {
            const btn = document.getElementById(id);
            if (!btn) return;
            if (key === tab) {
                btn.className = 'nav-pill px-4 py-2 rounded-full font-extrabold text-sm tracking-wide transition whitespace-nowrap shrink-0 bg-[#fef0b8] text-[#7c4a03] border-2 border-[#f3c969] shadow-xs';
            } else {
                btn.className = 'nav-pill px-4 py-2 rounded-full font-extrabold text-sm tracking-wide transition whitespace-nowrap shrink-0 bg-[#e6f3fd] hover:bg-[#d5ebfb] text-[#1e3a5f] border-2 border-transparent';
            }
        });

        document.querySelectorAll('[data-mob-nav]').forEach(btn => {
            const isActive = btn.dataset.mobNav === tab;
            btn.className = isActive
                ? 'mob-nav-pill px-3.5 py-1.5 rounded-full font-extrabold text-xs whitespace-nowrap shrink-0 bg-[#fef0b8] text-[#7c4a03] border border-[#f3c969]'
                : 'mob-nav-pill px-3.5 py-1.5 rounded-full font-extrabold text-xs whitespace-nowrap shrink-0 bg-[#e6f3fd] text-[#1e3a5f]';
        });

        if (tab === 'map') this.renderMapNodes();
        if (tab === 'practice') this.renderPracticeStages();
        if (tab === 'shop') this.renderShop();
        if (tab === 'rank') this.renderLeaderboardAndHistory();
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

    renderMapChapters() {
        const desktop = document.getElementById('mapChapterTabs');
        const mobile = document.getElementById('mapChapterTabsMobile');

        const buildButtons = (container, isMobile) => {
            if (!container) return;
            container.innerHTML = '';
            this.mapChapters.forEach((ch, idx) => {
                const active = idx === this.mapChapterIndex;
                const btn = document.createElement('button');
                btn.className = isMobile
                    ? `px-3 py-1.5 rounded-full text-xs font-extrabold transition ${active ? 'bg-amber-400 text-[#4a3008] shadow-xs' : 'bg-white text-[#1e3a5f] border border-sky-200'}`
                    : `px-3 py-1 rounded-full text-xs font-extrabold transition whitespace-nowrap ${active ? 'bg-amber-400 text-[#4a3008]' : 'text-[#1e3a5f] hover:bg-sky-100'}`;
                btn.textContent = ch.label;
                btn.onclick = () => {
                    this.mapChapterIndex = idx;
                    this.renderMapChapters();
                    this.renderMapNodes();
                };
                container.appendChild(btn);
            });
        };

        buildButtons(desktop, false);
        buildButtons(mobile, true);
    }

    getNodeIconSvg(status) {
        if (status === 'done') {
            return `
                <svg class="w-[clamp(26px,3vw,42px)] h-auto -mb-2.5 drop-shadow-sm relative z-10" viewBox="0 0 42 36" fill="none">
                    <path d="M6 19L16 29L36 7" stroke="#2f5d38" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
                    <path d="M6 19L16 29L36 7" stroke="#4ade80" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
            `;
        }
        if (status === 'current') {
            return `
                <svg class="w-[clamp(30px,3.6vw,50px)] h-auto -mb-2 drop-shadow-sm relative z-10 animate-float-gentle" viewBox="0 0 54 48" fill="none">
                    <path class="animate-sparkle" d="M10 18l2 5 5 2-5 2-2 5-2-5-5-2 5-2 2-5z" fill="#fde047" stroke="#92400e" stroke-width="1"/>
                    <path d="M24 44V8" stroke="#5b4032" stroke-width="3.5" stroke-linecap="round"/>
                    <path d="M25 10C32 7 38 13 46 11C43 16 44 21 47 25C39 27 32 22 25 25V10Z" fill="#fb923c" stroke="#5b4032" stroke-width="2.5" stroke-linejoin="round"/>
                </svg>
            `;
        }
        if (status === 'locked') {
            return `
                <svg class="w-[clamp(22px,2.6vw,36px)] h-auto -mb-2 drop-shadow-sm relative z-10" viewBox="0 0 36 40" fill="none">
                    <path d="M11 17V12C11 8.1 14.1 5 18 5C21.9 5 25 8.1 25 12V17" stroke="#475569" stroke-width="4" stroke-linecap="round"/>
                    <rect x="7" y="16" width="22" height="19" rx="5" fill="#cbd5e1" stroke="#475569" stroke-width="2.5"/>
                    <circle cx="18" cy="24" r="2.3" fill="#475569"/>
                    <path d="M18 26V30" stroke="#475569" stroke-width="2.3" stroke-linecap="round"/>
                </svg>
            `;
        }
        return '';
    }

    renderMapNodes() {
        const layer = document.getElementById('mapNodesLayer');
        if (!layer) return;
        layer.innerHTML = '';

        const grade = storage.getGrade();
        const activeRound = storage.getCurrentActiveRound(grade);
        const chapter = this.mapChapters[this.mapChapterIndex] || this.mapChapters[0];

        chapter.rounds.forEach((roundNum, idx) => {
            const coord = this.nodeCoords[idx];
            if (!coord) return;

            const isCompleted = storage.isRoundCompleted(grade, roundNum);
            const isUnlocked = storage.isRoundUnlocked(grade, roundNum);
            let status = 'locked';
            if (isCompleted) status = 'done';
            else if (roundNum === activeRound && isUnlocked) status = 'current';
            else if (isUnlocked) status = 'unlocked';

            const stoneClass = {
                done: 'stone-done',
                current: 'stone-current',
                unlocked: 'stone-unlocked',
                locked: 'stone-locked'
            }[status];

            let statusPill = '';
            if (status === 'done') {
                statusPill = `
                    <span class="stone-badge-pill text-emerald-700 border-emerald-200">
                        <span class="w-3.5 h-3.5 rounded-full bg-emerald-500 text-white inline-flex items-center justify-center text-[9px]">✓</span>
                        <span>Đã hoàn thành</span>
                    </span>
                `;
            } else if (status === 'current') {
                statusPill = `
                    <span class="stone-badge-pill text-amber-800 border-amber-300">
                        <span class="text-amber-500">★</span>
                        <span>Đang học</span>
                    </span>
                `;
            }

            const btn = document.createElement('button');
            btn.className = 'map-node flex flex-col items-center focus-visible:outline-2 focus-visible:outline-sky-500 rounded-2xl';
            btn.style.left = coord.left;
            btn.style.top = coord.top;
            btn.setAttribute('aria-label', `Vòng ${roundNum}`);
            btn.innerHTML = `
                ${this.getNodeIconSvg(status)}
                <div class="stone-disc ${stoneClass}">VÒNG ${roundNum}</div>
                ${statusPill}
            `;
            btn.onclick = () => this.handleRoundClick(roundNum, isUnlocked);
            layer.appendChild(btn);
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

        const stages = [
            { title: 'Đảo Khởi Động (Vòng 1 – 5)', subtitle: 'Làm quen từ vựng và mẫu câu cơ bản', start: 1, end: 5 },
            { title: 'Rừng Xanh Thông Thái (Vòng 6 – 10)', subtitle: 'Rèn luyện nghe hiểu và ngữ pháp trọng tâm', start: 6, end: 10 },
            { title: 'Vịnh Thử Thách (Vòng 11 – 15)', subtitle: 'Luyện tập tổng hợp cấp trường & quận', start: 11, end: 15 },
            { title: 'Đỉnh Cúp Vàng (Vòng 16 – 18)', subtitle: 'Chinh phục đề thi cấp tỉnh & quốc gia', start: 16, end: 18 }
        ];

        stages.forEach(stage => {
            const section = document.createElement('div');
            section.className = 'space-y-3';

            let cardsHtml = '';
            for (let r = stage.start; r <= stage.end; r++) {
                const isDone = storage.isRoundCompleted(grade, r);
                const isUnlocked = storage.isRoundUnlocked(grade, r);
                const isCurrent = r === activeRound && isUnlocked && !isDone;

                const statusText = isDone ? 'Đã hoàn thành' : isCurrent ? 'Đang học' : isUnlocked ? 'Sẵn sàng' : 'Chưa mở khóa';
                const statusColor = isDone ? 'text-emerald-700' : isCurrent ? 'text-amber-700' : isUnlocked ? 'text-sky-700' : 'text-slate-400';

                cardsHtml += `
                    <div class="bg-white rounded-3xl p-5 border-2 ${isCurrent ? 'border-amber-400 shadow-md' : isUnlocked ? 'border-sky-100 hover:border-sky-300 shadow-xs' : 'border-slate-200 opacity-85'} flex flex-col justify-between gap-4 transition">
                        <div class="flex items-center justify-between">
                            <span class="text-xs font-extrabold ${statusColor}">${statusText}</span>
                            <i data-lucide="${isDone ? 'check-circle-2' : isUnlocked ? 'flag' : 'lock'}" class="w-4 h-4 ${statusColor}"></i>
                        </div>
                        <div class="text-center py-1">
                            <div class="font-display text-xl font-extrabold text-[#1e3a5f]">Vòng ${r}</div>
                            <p class="text-xs text-slate-500 font-semibold mt-0.5">Lớp ${grade} · 30–200 câu</p>
                        </div>
                        <button onclick="app.handleRoundClick(${r}, ${isUnlocked})" class="w-full py-2.5 rounded-2xl font-extrabold text-xs transition ${
                            isCurrent
                                ? 'bg-amber-400 hover:bg-amber-500 text-[#4a3008]'
                                : isUnlocked
                                    ? 'bg-sky-500 hover:bg-sky-600 text-white'
                                    : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                        }">
                            ${isDone ? 'Ôn Lại Vòng' : isUnlocked ? 'Vào Học Ngay' : 'Mở Khóa'}
                        </button>
                    </div>
                `;
            }

            section.innerHTML = `
                <div>
                    <h3 class="font-display text-xl font-extrabold text-[#1e3a5f]">${stage.title}</h3>
                    <p class="text-xs text-slate-500 font-semibold">${stage.subtitle}</p>
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">${cardsHtml}</div>
            `;
            container.appendChild(section);
        });

        if (window.lucide) lucide.createIcons();
    }

    renderOfficialExams() {
        const grid = document.getElementById('officialExamsGrid');
        if (!grid) return;
        grid.innerHTML = '';

        const exams = [
            { title: 'Vòng Cấp Trường', desc: 'Bài thi sát hạch đầu tiên với đồng hồ bấm giờ tiêu chuẩn.', icon: 'school', accent: 'bg-sky-50 border-sky-200 text-sky-700' },
            { title: 'Vòng Cấp Quận / Huyện', desc: 'Cấu trúc 100 câu hỏi tổng hợp nghe, từ vựng và ngữ pháp.', icon: 'map-pin', accent: 'bg-emerald-50 border-emerald-200 text-emerald-700' },
            { title: 'Vòng Cấp Tỉnh / Thành Phố', desc: 'Thi đấu nghiêm ngặt với cơ chế giám sát rời màn hình.', icon: 'award', accent: 'bg-amber-50 border-amber-200 text-amber-700' },
            { title: 'Vòng Chung Kết Quốc Gia', desc: 'Chinh phục chiếc cúp vàng danh giá nhất của OlyKids.', icon: 'trophy', accent: 'bg-orange-50 border-orange-200 text-orange-700' }
        ];

        exams.forEach(ex => {
            const card = document.createElement('div');
            card.className = 'bg-white rounded-3xl p-6 border-2 border-sky-100 shadow-sm flex flex-col justify-between gap-4';
            card.innerHTML = `
                <div class="flex items-start justify-between gap-3">
                    <div class="w-12 h-12 rounded-2xl border ${ex.accent} flex items-center justify-center shrink-0">
                        <i data-lucide="${ex.icon}" class="w-6 h-6"></i>
                    </div>
                    <span class="text-xs font-extrabold text-slate-400">Thi chính thức</span>
                </div>
                <div>
                    <h4 class="font-display text-xl font-extrabold text-[#1e3a5f]">${ex.title}</h4>
                    <p class="text-sm text-slate-500 font-semibold mt-1">${ex.desc}</p>
                </div>
                <button class="bg-amber-400 hover:bg-amber-500 text-[#4a3008] font-extrabold py-2.5 px-5 rounded-2xl text-sm transition self-start">
                    Đăng Ký & Vào Thi
                </button>
            `;
            card.querySelector('button').onclick = () => this.openOfficialExamModal(ex.title);
            grid.appendChild(card);
        });

        if (window.lucide) lucide.createIcons();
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
                        <p class="text-xs text-slate-500 font-semibold">Quay lại Bản Đồ và thử sức với Vòng 2 cùng Hổ Con nhé!</p>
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
        this.renderMapNodes();
        this.renderGrades();
        this.renderPracticeStages();
        this.renderShop();
        this.renderLeaderboardAndHistory();
    }

    handleRoundClick(round, isUnlocked) {
        if (isUnlocked) {
            this.openConfigModal(round, false);
        } else {
            this.openVipModal(round);
        }
    }

    openVipModal(round) {
        this.selectedRound = round;
        const modal = document.getElementById('vipModal');
        if (modal) {
            modal.classList.remove('hidden');
            modal.classList.add('flex');
        }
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
            this.showToast('Mở khóa thành công toàn bộ 18 vòng ôn luyện!', 'success');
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
        if (title) title.textContent = `Lớp ${grade} · Vòng ${round}`;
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

    openOfficialExamModal(examTitle) {
        this.pendingOfficialExamTitle = examTitle;
        const heading = document.getElementById('officialModalHeading');
        const nameInput = document.getElementById('examStudentName');
        const classInput = document.getElementById('examStudentClass');
        if (heading) heading.querySelector('span').textContent = examTitle;
        if (nameInput && !nameInput.value) nameInput.value = storage.getStudentName();
        if (classInput && !classInput.value) classInput.value = `${storage.getGrade()}A`;

        const modal = document.getElementById('officialExamModal');
        if (modal) {
            modal.classList.remove('hidden');
            modal.classList.add('flex');
        }
    }

    closeOfficialExamModal() {
        const modal = document.getElementById('officialExamModal');
        if (modal) {
            modal.classList.add('hidden');
            modal.classList.remove('flex');
        }
    }

    startOfficialExam() {
        const name = (document.getElementById('examStudentName')?.value || '').trim();
        const studentClass = (document.getElementById('examStudentClass')?.value || '').trim();
        const school = (document.getElementById('examStudentSchool')?.value || '').trim();
        const sessionCode = (document.getElementById('examSessionCode')?.value || '').trim();

        if (!name || !studentClass || !school || !sessionCode) {
            this.showToast('Vui lòng điền đầy đủ họ tên, lớp, trường và mã ca thi!', 'warning');
            return;
        }

        this.closeOfficialExamModal();
        this.startExamSession(1, 30, true, {
            name,
            studentClass,
            school,
            sessionCode,
            examTitle: this.pendingOfficialExamTitle || 'Vòng Chung Kết OlyKids'
        });
    }

    startExamSession(round, count, isOfficial, examInfo = {}) {
        const grade = storage.getGrade();
        const questions = questionManager.getQuestions(grade, round, count);
        examEngine.startExam(questions, isOfficial, examInfo, round, grade);

        ['mapView', 'practiceView', 'officialView', 'shopView', 'rankView', 'resultsView'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.classList.add('hidden');
        });
        document.getElementById('examView')?.classList.remove('hidden');

        const roundTitle = document.getElementById('examRoundTitle');
        const gradeTitle = document.getElementById('examGradeTitle');
        if (roundTitle) roundTitle.textContent = isOfficial ? examInfo.examTitle : `Vòng Ôn Luyện ${round}`;
        if (gradeTitle) gradeTitle.textContent = `Khối Lớp ${grade} · Tiếng Anh OlyKids`;

        this.renderCurrentQuestion();
        this.renderPalette();
    }

    renderCurrentQuestion() {
        const area = document.getElementById('questionContentArea');
        const q = examEngine.questions[examEngine.currentIndex];
        if (!area || !q) return;

        const answeredCount = examEngine.questions.filter(x => x.userAnswer !== null && x.userAnswer !== '').length;
        document.getElementById('answeredCountBadge').textContent = `${answeredCount}/${examEngine.questions.length}`;
        document.getElementById('currentScoreDisplay').textContent = `${answeredCount * 50}`;

        const typeLabels = {
            mc: 'Trắc nghiệm',
            listening: 'Nghe hiểu',
            unscramble: 'Sắp xếp câu / từ',
            fill: 'Điền khuyết',
            matching: 'Ghép cặp từ vựng'
        };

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
        } else if (q.type === 'unscramble' || q.type === 'fill') {
            const safeVal = String(q.userAnswer || '').replace(/"/g, '&quot;');
            html += `
                <div class="pt-2">
                    <input type="text" id="textAnswerInput" value="${safeVal}" oninput="app.selectTextAnswer(this.value)" placeholder="Nhập câu trả lời của bé tại đây..." class="w-full px-4 py-3.5 rounded-2xl border-2 border-sky-200 focus:outline-none focus:border-sky-500 font-bold text-[#1e3a5f]">
                </div>
            `;
        } else if (q.type === 'matching') {
            html += `<div class="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">`;
            q.pairs.forEach(p => {
                html += `
                    <div class="p-4 bg-sky-50/70 rounded-2xl border border-sky-200 flex justify-between items-center font-bold">
                        <span class="text-sky-900">${p.en}</span>
                        <span class="text-amber-500">→</span>
                        <span class="text-slate-700">${p.vi}</span>
                    </div>
                `;
            });
            html += `</div>`;
        }

        html += `</div>`;
        area.innerHTML = html;

        const btnFlag = document.getElementById('btnFlag');
        if (btnFlag) {
            btnFlag.className = q.isFlagged
                ? 'flex items-center gap-1.5 bg-amber-400 text-[#4a3008] px-4 py-2.5 rounded-2xl font-extrabold text-sm shadow-xs transition'
                : 'flex items-center gap-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 px-4 py-2.5 rounded-2xl font-extrabold text-sm border border-amber-200 transition';
        }

        if (window.lucide) lucide.createIcons();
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
            examEngine.currentIndex--;
            this.renderCurrentQuestion();
            this.renderPalette();
        }
    }

    nextQuestion() {
        if (examEngine.currentIndex < examEngine.questions.length - 1) {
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
            const isAnswered = q.userAnswer !== null && q.userAnswer !== '';
            const isFlagged = q.isFlagged;

            let bgClass = 'bg-slate-100 text-slate-700 border border-slate-200';
            if (isAnswered) bgClass = 'bg-emerald-500 text-white font-extrabold';
            if (isFlagged) bgClass = 'bg-amber-400 text-[#4a3008] font-extrabold';
            if (isCurrent) bgClass += ' ring-2 ring-sky-500 ring-offset-2';

            btn.className = `w-10 h-10 rounded-xl font-bold text-xs exam-palette-btn flex items-center justify-center ${bgClass}`;
            btn.textContent = idx + 1;
            btn.onclick = () => {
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
        this.openConfirmModal(
            'Nộp bài ngay?',
            'Hổ Con sẽ chấm điểm, cộng sao và thưởng xu ngay sau khi bạn nộp bài.',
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
        if (results.isOfficial && results.examInfo) {
            certBox.classList.remove('hidden');
            document.getElementById('certStudentName').textContent = results.examInfo.name;
            document.getElementById('certClass').textContent = results.examInfo.studentClass;
            document.getElementById('certSchool').textContent = results.examInfo.school;
            document.getElementById('certTitle').textContent = results.rankingTitle;
            document.getElementById('certScore').textContent = results.score;
        } else {
            certBox.classList.add('hidden');
        }

        this.refreshAllViews();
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
            } else if (q.type === 'unscramble' || q.type === 'fill') {
                correctText = q.correctAnswer;
                if (q.userAnswer) {
                    userText = q.userAnswer;
                    isCorrect = q.userAnswer.trim().toLowerCase() === q.correctAnswer.toLowerCase();
                }
            } else if (q.type === 'matching') {
                correctText = q.pairs.map(p => `${p.en} = ${p.vi}`).join(', ');
                userText = 'Đã xem cặp từ';
                isCorrect = true;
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
