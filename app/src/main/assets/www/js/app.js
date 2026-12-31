class App {
    constructor() {
        this.selectedRound = null;
        this.isOfficialExam = false;
        this.pendingOfficialExamTitle = null;
        this.init();
    }

    init() {
        this.renderGrades();
        this.renderPracticeStages();
        this.renderOfficialExams();
        this.updateHeaderStats();
        if (window.lucide) lucide.createIcons();
    }

    updateHeaderStats() {
        const grade = storage.getGrade();
        document.getElementById('coinDisplay').textContent = storage.getCoins();
        document.getElementById('headerGradeBadge').textContent = `Lớp ${grade}`;
        document.getElementById('heroGradeDisplay').textContent = `Lớp ${grade}`;
    }

    renderGrades() {
        const container = document.getElementById('gradeSelector');
        if (!container) return;
        container.innerHTML = '';
        const currentGrade = storage.getGrade();

        for (let g = 1; g <= 12; g++) {
            const btn = document.createElement('button');
            const isActive = g === currentGrade;
            btn.className = `py-2.5 px-3 rounded-2xl font-extrabold text-sm transition ${
                isActive
                    ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-md shadow-orange-200'
                    : 'bg-white hover:bg-amber-50 text-slate-700 border border-amber-200'
            }`;
            btn.textContent = `Lớp ${g}`;
            btn.onclick = () => {
                storage.setGrade(g);
                this.init();
            };
            container.appendChild(btn);
        }
    }

    switchMode(mode) {
        const tabPractice = document.getElementById('tabPractice');
        const tabExam = document.getElementById('tabExam');
        const practiceContainer = document.getElementById('practiceContainer');
        const examContainer = document.getElementById('examContainer');

        if (mode === 'practice') {
            tabPractice.className = "pb-3 font-extrabold text-amber-700 border-b-4 border-amber-600 flex items-center space-x-2 transition text-base";
            tabExam.className = "pb-3 font-extrabold text-slate-400 border-b-4 border-transparent hover:text-slate-600 flex items-center space-x-2 transition text-base";
            practiceContainer.classList.remove('hidden');
            examContainer.classList.add('hidden');
        } else {
            tabExam.className = "pb-3 font-extrabold text-amber-700 border-b-4 border-amber-600 flex items-center space-x-2 transition text-base";
            tabPractice.className = "pb-3 font-extrabold text-slate-400 border-b-4 border-transparent hover:text-slate-600 flex items-center space-x-2 transition text-base";
            examContainer.classList.remove('hidden');
            practiceContainer.classList.add('hidden');
        }
    }

    renderPracticeStages() {
        const container = document.getElementById('practiceContainer');
        if (!container) return;
        container.innerHTML = '';
        const grade = storage.getGrade();

        const stages = [
            { title: "Chú Ong Chăm Chỉ (Chặng 1 - 6)", subtitle: "Tương đương vòng loại", start: 1, end: 6 },
            { title: "Khu Vườn Kỳ Diệu (Chặng 7 - 10)", subtitle: "Tương đương vòng cấp trường", start: 7, end: 10 },
            { title: "Mê Cung Kỳ Bí (Chặng 11 - 14)", subtitle: "Tương đương vòng cấp phường/quận", start: 11, end: 14 },
            { title: "Chinh Phục Đỉnh Cao (Chặng 15 - 18)", subtitle: "Tương đương vòng cấp tỉnh & quốc gia", start: 15, end: 18 }
        ];

        stages.forEach(stage => {
            const section = document.createElement('div');
            section.className = "space-y-3";

            let sectionHeader = `
                <div>
                    <h3 class="text-base font-extrabold text-amber-900">${stage.title}</h3>
                    <p class="text-xs text-amber-700 font-medium">${stage.subtitle}</p>
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            `;

            let cardsHtml = '';
            for (let r = stage.start; r <= stage.end; r++) {
                const isUnlocked = storage.isRoundUnlocked(grade, r);
                const isFree = r <= 3;

                cardsHtml += `
                    <div class="bg-white rounded-3xl p-5 border ${isUnlocked ? 'border-amber-200 hover:border-amber-400 shadow-sm' : 'border-slate-200 opacity-90'} flex flex-col justify-between space-y-4 transition">
                        <div class="flex justify-between items-center">
                            <span class="text-[11px] font-extrabold px-3 py-1 rounded-full ${isFree ? 'bg-emerald-100 text-emerald-700' : isUnlocked ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-500'}">
                                ${isFree ? 'Miễn Phí ✓' : isUnlocked ? 'Đã Mở' : 'Khóa 🔒'}
                            </span>
                            <i data-lucide="${isUnlocked ? 'award' : 'lock'}" class="w-5 h-5 ${isUnlocked ? 'text-amber-500' : 'text-slate-400'}"></i>
                        </div>
                        <div class="text-center py-2">
                            <div class="w-12 h-12 bg-amber-50 rounded-2xl flex items-center justify-center mx-auto mb-2 text-xl shadow-inner">🐝</div>
                            <h4 class="font-extrabold text-slate-800 text-lg">Chặng ${r}</h4>
                            <p class="text-xs text-slate-500 mt-0.5">Ôn tập • 30 câu</p>
                        </div>
                        <button onclick="app.handleRoundClick(${r}, ${isUnlocked})" class="w-full py-2.5 rounded-2xl font-bold text-xs transition ${
                            isUnlocked
                                ? 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white shadow-md shadow-orange-200'
                                : 'bg-slate-100 hover:bg-amber-100 text-slate-700 border border-slate-200'
                        }">
                            ${isUnlocked ? 'Khám Phá ▸' : 'Mở Khóa'}
                        </button>
                    </div>
                `;
            }

            section.innerHTML = sectionHeader + cardsHtml + `</div>`;
            container.appendChild(section);
        });

        if (window.lucide) lucide.createIcons();
    }

    handleRoundClick(round, isUnlocked) {
        if (isUnlocked) {
            this.openConfigModal(round, false);
        } else {
            this.openVipModal(round);
        }
    }

    renderOfficialExams() {
        const grid = document.getElementById('officialExamsGrid');
        if (!grid) return;
        grid.innerHTML = '';

        const exams = [
            { title: "Vòng Cấp Trường (School Level)", desc: "Vòng sát hạch đầu tiên tại cấp trường. Đòi hỏi sự tập trung cao độ và tính giờ nghiêm ngặt.", icon: "school", color: "from-amber-500 to-orange-600" },
            { title: "Vòng Cấp Phường / Quận (District Level)", desc: "Vòng thi loại cấp huyện/quận. Cấu hình chuẩn 100-200 câu hỏi theo quy chế IOE.", icon: "map-pin", color: "from-orange-600 to-rose-600" },
            { title: "Vòng Cấp Tỉnh / Thành Phố (Provincial Level)", desc: "Vòng thi cấp tỉnh đỉnh cao. Chống gian lận chuyển tab tối đa 3 lần.", icon: "award", color: "from-rose-600 to-purple-600" },
            { title: "Vòng Cấp Quốc Gia (National Level)", desc: "Vòng thi chung kết toàn quốc IOE. Vinh danh Thần đồng Tiếng Anh xuất sắc nhất.", icon: "crown", color: "from-amber-600 to-yellow-600" }
        ];

        exams.forEach((ex) => {
            const card = document.createElement('div');
            card.className = `bg-gradient-to-br ${ex.color} rounded-3xl p-6 text-white shadow-lg flex flex-col justify-between space-y-4 border-2 border-amber-300`;
            card.innerHTML = `
                <div class="flex justify-between items-start">
                    <div class="w-12 h-12 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center">
                        <i data-lucide="${ex.icon}" class="w-6 h-6 text-white"></i>
                    </div>
                    <span class="bg-white/25 backdrop-blur-md text-white text-xs font-bold px-3 py-1 rounded-full">Thi chính thức</span>
                </div>
                <div>
                    <h4 class="text-lg font-extrabold">${ex.title}</h4>
                    <p class="text-amber-100 text-xs mt-1 font-medium">${ex.desc}</p>
                </div>
                <button class="bg-white hover:bg-amber-50 text-slate-900 font-extrabold py-2.5 px-4 rounded-2xl text-sm transition shadow-sm self-start">
                    Đăng Ký Thi Thử & Vào Thi ▸
                </button>
            `;
            card.querySelector('button').onclick = () => {
                this.openOfficialExamModal(ex.title);
            };
            grid.appendChild(card);
        });
        if (window.lucide) lucide.createIcons();
    }

    openVipModal(round) {
        this.selectedRound = round;
        document.getElementById('vipModal').classList.remove('hidden');
        document.getElementById('vipModal').classList.add('flex');
    }

    closeVipModal() {
        document.getElementById('vipModal').classList.add('hidden');
        document.getElementById('vipModal').classList.remove('flex');
    }

    verifyVipCode() {
        const code = document.getElementById('vipCodeInput').value.trim().toUpperCase();
        if (code === 'OLY2025' || code === 'VIP') {
            storage.unlockAllVip();
            this.closeVipModal();
            alert('🎉 Mở khóa thành công toàn bộ vòng ôn luyện!');
            this.renderPracticeStages();
        } else {
            alert('❌ Mã VIP không chính xác! Vui lòng thử lại (VD: OLY2025)');
        }
    }

    openConfigModal(round, isOfficial) {
        this.selectedRound = round;
        this.isOfficialExam = isOfficial;
        const modal = document.getElementById('configModal');
        const optionsContainer = document.getElementById('questionCountOptions');
        optionsContainer.innerHTML = '';

        const grade = storage.getGrade();
        const counts = (grade === 1) ? [100] : [30, 50, 100, 200];

        counts.forEach(count => {
            const btn = document.createElement('button');
            btn.className = "bg-amber-50 hover:bg-amber-500 hover:text-white text-amber-900 font-extrabold py-3 rounded-2xl border border-amber-200 transition";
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
        document.getElementById('configModal').classList.add('hidden');
        document.getElementById('configModal').classList.remove('flex');
    }

    openOfficialExamModal(examTitle) {
        this.pendingOfficialExamTitle = examTitle;
        document.getElementById('officialExamModal').classList.remove('hidden');
        document.getElementById('officialExamModal').classList.add('flex');
    }

    closeOfficialExamModal() {
        document.getElementById('officialExamModal').classList.add('hidden');
        document.getElementById('officialExamModal').classList.remove('flex');
    }

    startOfficialExam() {
        const name = document.getElementById('examStudentName').value.trim();
        const studentClass = document.getElementById('examStudentClass').value.trim();
        const school = document.getElementById('examStudentSchool').value.trim();
        const sessionCode = document.getElementById('examSessionCode').value.trim();

        if (!name || !studentClass || !school || !sessionCode) {
            alert('⚠️ Vui lòng điền đầy đủ thông tin học sinh và mã ca thi!');
            return;
        }

        this.closeOfficialExamModal();
        this.startExamSession(1, 100, true, { name, studentClass, school, sessionCode, examTitle: this.pendingOfficialExamTitle });
    }

    startExamSession(round, count, isOfficial, examInfo = {}) {
        const questions = questionManager.getQuestions(storage.getGrade(), round, count);
        examEngine.startExam(questions, isOfficial, examInfo);

        document.getElementById('homeView').classList.add('hidden');
        document.getElementById('resultsView').classList.add('hidden');
        document.getElementById('examView').classList.remove('hidden');

        document.getElementById('examRoundTitle').textContent = isOfficial ? examInfo.examTitle : `Vòng Ôn Luyện ${round}`;
        document.getElementById('examGradeTitle').textContent = `Khối ${storage.getGrade()} - Tiếng Anh IOE`;

        this.renderCurrentQuestion();
        this.renderPalette();
    }

    renderCurrentQuestion() {
        const area = document.getElementById('questionContentArea');
        const q = examEngine.questions[examEngine.currentIndex];
        if (!q) return;

        document.getElementById('answeredCountBadge').textContent = `${examEngine.questions.filter(x => x.userAnswer !== null).length}/${examEngine.questions.length}`;
        document.getElementById('currentScoreDisplay').textContent = `${examEngine.questions.filter(x => x.userAnswer !== null).length * 50}`;

        let html = `
            <div class="space-y-4">
                <div class="flex items-center justify-between">
                    <span class="text-xs font-bold uppercase tracking-wider text-amber-800 bg-amber-100 px-3 py-1 rounded-full">Câu hỏi ${examEngine.currentIndex + 1} / ${examEngine.questions.length}</span>
                    <span class="text-xs font-semibold text-slate-400">Dạng: ${q.type.toUpperCase()}</span>
                </div>
                <h3 class="text-lg font-bold text-slate-800">${q.question}</h3>
        `;

        if (q.audioText) {
            html += `
                <div class="flex items-center space-x-3 bg-amber-50 p-4 rounded-2xl border border-amber-200">
                    <button onclick="audioManager.speak('${q.audioText}')" class="bg-amber-600 hover:bg-amber-700 text-white p-3 rounded-xl shadow-sm transition flex items-center space-x-2">
                        <i data-lucide="volume-2" class="w-5 h-5"></i> <span class="text-xs font-bold">Phát âm thanh</span>
                    </button>
                    <span class="text-xs text-amber-900 font-medium">Bấm để nghe phát âm từ vựng / đoạn hội thoại</span>
                </div>
            `;
        }

        if (q.type === 'mc' || q.type === 'listening') {
            html += `<div class="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">`;
            q.options.forEach((opt, idx) => {
                const isSelected = q.userAnswer === idx;
                html += `
                    <button onclick="app.selectOption(${idx})" class="p-4 rounded-2xl border text-left font-semibold transition flex items-center space-x-3 ${
                        isSelected
                            ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white border-orange-500 shadow-md shadow-orange-200'
                            : 'bg-amber-50/50 hover:bg-amber-50 text-slate-700 border-amber-200'
                    }">
                        <span class="w-8 h-8 rounded-xl ${isSelected ? 'bg-white/20 text-white' : 'bg-amber-200 text-amber-900'} flex items-center justify-center font-bold text-sm">${String.fromCharCode(65 + idx)}</span>
                        <span>${opt}</span>
                    </button>
                `;
            });
            html += `</div>`;
        } else if (q.type === 'unscramble' || q.type === 'fill') {
            html += `
                <div class="pt-2 space-y-3">
                    <input type="text" id="textAnswerInput" value="${q.userAnswer || ''}" oninput="app.selectTextAnswer(this.value)" placeholder="Nhập câu trả lời của bạn tại đây..." class="w-full px-4 py-3 rounded-2xl border border-amber-200 focus:outline-none focus:ring-2 focus:ring-amber-500 font-semibold">
                </div>
            `;
        } else if (q.type === 'matching') {
            html += `<div class="grid grid-cols-2 gap-4 pt-2">`;
            q.pairs.forEach((p, idx) => {
                html += `
                    <div class="p-4 bg-amber-50/50 rounded-2xl border border-amber-200 flex justify-between items-center">
                        <span class="font-bold text-amber-900">${p.en}</span>
                        <span class="text-slate-400">➔</span>
                        <span class="font-bold text-slate-700">${p.vi}</span>
                    </div>
                `;
            });
            html += `</div>`;
        }

        html += `</div>`;
        area.innerHTML = html;

        // Update flag button state
        const btnFlag = document.getElementById('btnFlag');
        if (q.isFlagged) {
            btnFlag.className = "flex items-center space-x-2 bg-amber-500 text-white px-4 py-2.5 rounded-2xl font-bold shadow-sm transition";
        } else {
            btnFlag.className = "flex items-center space-x-2 bg-amber-50 hover:bg-amber-100 text-amber-800 px-4 py-2.5 rounded-2xl font-bold border border-amber-200 transition";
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
        }
    }

    nextQuestion() {
        if (examEngine.currentIndex < examEngine.questions.length - 1) {
            examEngine.currentIndex++;
            this.renderCurrentQuestion();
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

            let bgClass = "bg-slate-100 text-slate-700 border border-slate-200";
            if (isAnswered) bgClass = "bg-emerald-500 text-white font-bold";
            if (isFlagged) bgClass = "bg-amber-400 text-white font-bold";
            if (isCurrent) bgClass += " ring-2 ring-amber-600 ring-offset-2";

            btn.className = `w-10 h-10 rounded-xl font-semibold text-xs transition exam-palette-btn flex items-center justify-center ${bgClass}`;
            btn.textContent = idx + 1;
            btn.onclick = () => {
                examEngine.currentIndex = idx;
                this.renderCurrentQuestion();
            };
            grid.appendChild(btn);
        });
    }

    confirmExitExam() {
        if (confirm('Bạn có chắc chắn muốn thoát khỏi bài thi? Tiến độ hiện tại sẽ không được lưu.')) {
            examEngine.stopTimer();
            this.showHome();
        }
    }

    confirmSubmitExam() {
        if (confirm('Bạn có chắc chắn muốn nộp bài thi ngay bây giờ?')) {
            examEngine.submitExam(false);
        }
    }

    showResults(results) {
        document.getElementById('examView').classList.add('hidden');
        document.getElementById('resultsView').classList.remove('hidden');

        document.getElementById('resultRankingTitle').textContent = results.rankingTitle;
        document.getElementById('resTotalScore').textContent = results.score;
        document.getElementById('resCorrectCount').textContent = `${results.correctCount}/${results.total}`;
        document.getElementById('resTimeTaken').textContent = results.timeStr;

        if (results.isOfficial && results.examInfo) {
            document.getElementById('certificateBox').classList.remove('hidden');
            document.getElementById('certStudentName').textContent = results.examInfo.name;
            document.getElementById('certClass').textContent = results.examInfo.studentClass;
            document.getElementById('certSchool').textContent = results.examInfo.school;
            document.getElementById('certTitle').textContent = results.rankingTitle;
            document.getElementById('certScore').textContent = results.score;

            // Trigger confetti
            if (window.confetti) {
                confetti({ particleCount: 150, spread: 80, origin: { y: 0.6 } });
            }
        } else {
            document.getElementById('certificateBox').classList.add('hidden');
            if (window.confetti) {
                confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
            }
        }
    }

    showHome() {
        document.getElementById('examView').classList.add('hidden');
        document.getElementById('resultsView').classList.add('hidden');
        document.getElementById('homeView').classList.remove('hidden');
        this.updateHeaderStats();
        if (window.lucide) lucide.createIcons();
    }

    showChibiShop() {
        document.getElementById('chibiModal').classList.remove('hidden');
        document.getElementById('chibiModal').classList.add('flex');
    }

    closeChibiShop() {
        document.getElementById('chibiModal').classList.add('hidden');
        document.getElementById('chibiModal').classList.remove('flex');
    }

    buyItem(itemName, price) {
        if (storage.deductCoins(price)) {
            storage.addToInventory(itemName);
            alert(`🎉 Bạn đã mua thành công "${itemName}"!`);
            this.updateHeaderStats();
            this.closeChibiShop();
        } else {
            alert('❌ Bạn không đủ xu để mua vật phẩm này! Hãy tích cực luyện thi thêm nhé.');
        }
    }

    showHistory() {
        const history = storage.getHistory();
        if (history.length === 0) {
            alert('Chưa có lịch sử làm bài thi nào.');
            return;
        }
        let msg = "📜 LỊCH SỬ THI ĐẤU & ÔN LUYỆN:\n\n";
        history.slice(0, 10).forEach((h, i) => {
            msg += `${i + 1}. Ngày: ${h.date} | Điểm: ${h.score} | Đúng: ${h.correctCount}/${h.total} | ${h.rankingTitle}\n`;
        });
        alert(msg);
    }

    showReviewModal() {
        alert('Tính năng xem lại đáp án chi tiết và giải thích (Explanation) đang được hiển thị trực tiếp sau khi hoàn thành vòng thi.');
    }
}

const app = new App();
