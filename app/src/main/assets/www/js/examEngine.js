class ExamEngine {
    constructor() {
        this.questions = [];
        this.currentIndex = 0;
        this.timeLeft = 30 * 60;
        this.timerInterval = null;
        this.isOfficial = false;
        this.violationCount = 0;
        this.examInfo = {};
        this.startTime = null;
        this.currentRound = 1;
        this.currentGrade = 5;
    }

    startExam(questions, isOfficial = false, examInfo = {}, round = 1, grade = 5, durationMinutes = 30) {
        this.questions = questions;
        this.currentIndex = 0;
        const safeMins = Math.min(120, Math.max(5, parseInt(durationMinutes, 10) || 30));
        this.timeLeft = safeMins * 60;
        this.isOfficial = isOfficial;
        this.examInfo = examInfo;
        this.violationCount = 0;
        this.startTime = Date.now();
        this.currentRound = round;
        this.currentGrade = grade;

        this.startTimer();
        this.setupAntiCheat();
    }

    startTimer() {
        if (this.timerInterval) clearInterval(this.timerInterval);
        const timerDisplay = document.getElementById('timerDisplay');
        const timerContainer = document.getElementById('timerContainer');
        const initMins = Math.floor(this.timeLeft / 60).toString().padStart(2, '0');
        const initSecs = (this.timeLeft % 60).toString().padStart(2, '0');
        if (timerDisplay) timerDisplay.textContent = `${initMins}:${initSecs}`;
        if (timerContainer) {
            timerContainer.classList.remove('bg-rose-50', 'border-rose-300', 'text-rose-600');
        }

        this.timerInterval = setInterval(() => {
            this.timeLeft--;
            const mins = Math.floor(this.timeLeft / 60);
            const secs = this.timeLeft % 60;
            if (timerDisplay) {
                timerDisplay.textContent = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
            }

            if (this.timeLeft < 300 && timerContainer) {
                timerContainer.classList.add('bg-rose-50', 'border-rose-300', 'text-rose-600');
            }

            if (this.timeLeft <= 0) {
                clearInterval(this.timerInterval);
                this.submitExam(true);
            }
        }, 1000);
    }

    setupAntiCheat() {
        if (!this.isOfficial) return;
        window.onblur = () => {
            this.violationCount++;
            if (this.violationCount >= 3) {
                if (typeof app !== 'undefined') {
                    app.showToast('Bạn đã rời khỏi màn hình thi quá 3 lần. Hệ thống tự động nộp bài!', 'error');
                }
                this.submitExam(true);
            } else if (typeof app !== 'undefined') {
                app.showToast(`Cảnh báo (${this.violationCount}/3): Không chuyển tab khi đang thi chính thức!`, 'warning');
            }
        };
    }

    stopTimer() {
        if (this.timerInterval) clearInterval(this.timerInterval);
        window.onblur = null;
    }

    recordAnswer(index, answer) {
        if (this.questions[index]) {
            this.questions[index].userAnswer = answer;
        }
    }

    toggleFlag(index) {
        if (this.questions[index]) {
            this.questions[index].isFlagged = !this.questions[index].isFlagged;
        }
    }

    isArrangeType(type) {
        const t = String(type || '').trim().toUpperCase();
        return t === 'UNSCRAMBLE' || t === 'SX' || t === 'SAPXEP' || t === 'ARRANGE';
    }

    normalizeArrangeText(str) {
        return String(str ?? '')
            .trim()
            .toLowerCase()
            .replace(/\s+/g, ' ')
            .replace(/\s+([?.!,;:])/g, '$1')
            .replace(/[.?!]+$/g, '')
            .trim();
    }

    isArrangeCorrect(q) {
        if (!q || !q.userAnswer) return false;
        return this.normalizeArrangeText(q.userAnswer) === this.normalizeArrangeText(q.correctAnswer);
    }

    isQuestionAnswered(q) {
        if (!q) return false;
        const isMatching = q.type === 'matching' || String(q.type || '').toUpperCase() === 'NOI';
        if (isMatching) {
            return Boolean(q.userAnswer && typeof q.userAnswer === 'object' && Object.keys(q.userAnswer).length > 0);
        }
        return q.userAnswer !== null && q.userAnswer !== '';
    }

    isMatchingCorrect(q) {
        if (!q || !Array.isArray(q.pairs) || !q.pairs.length) return false;
        if (!q.userAnswer || typeof q.userAnswer !== 'object') return false;
        return q.pairs.every((p, idx) => {
            const chosen = String(q.userAnswer[idx] ?? '').trim().toLowerCase();
            return chosen !== '' && chosen === String(p.vi ?? '').trim().toLowerCase();
        });
    }

    calculateResults() {
        let correctCount = 0;
        this.questions.forEach(q => {
            if (q.type === 'mc' || q.type === 'listening') {
                if (q.userAnswer === q.correctIndex) correctCount++;
            } else if (this.isArrangeType(q.type)) {
                if (this.isArrangeCorrect(q)) correctCount++;
            } else if (q.type === 'fill') {
                if (q.userAnswer && q.userAnswer.trim().toLowerCase() === String(q.correctAnswer || '').trim().toLowerCase()) correctCount++;
            } else if (q.type === 'matching' || String(q.type || '').toUpperCase() === 'NOI') {
                if (this.isMatchingCorrect(q)) correctCount++;
            }
        });

        const total = this.questions.length;
        const score = total > 0 ? Math.round((correctCount / total) * 2000) : 0;
        const earnedStars = Math.max(10, Math.round((correctCount / Math.max(1, total)) * 40));
        const earnedCoins = 100 + Math.round((correctCount / Math.max(1, total)) * 100);
        const timeTakenSecs = Math.floor((Date.now() - this.startTime) / 1000);
        const mins = Math.floor(timeTakenSecs / 60);
        const secs = timeTakenSecs % 60;
        const timeStr = `${mins}:${secs.toString().padStart(2, '0')}`;

        let rankingTitle = 'Bé Nỗ Lực';
        if (score >= 1900) rankingTitle = 'Thần Đồng Tiếng Anh (Giải Nhất)';
        else if (score >= 1700) rankingTitle = 'Siêu Sao Ngữ Pháp';
        else if (score >= 1500) rankingTitle = 'Cao Thủ Từ Vựng';
        else if (score >= 1000) rankingTitle = 'Sĩ Tử Chăm Chỉ';

        return {
            score,
            correctCount,
            total,
            timeStr,
            rankingTitle,
            earnedStars,
            earnedCoins,
            round: this.currentRound,
            grade: this.currentGrade,
            isOfficial: this.isOfficial,
            examInfo: this.examInfo
        };
    }

    submitExam(isAuto = false) {
        this.stopTimer();
        const results = this.calculateResults();
        storage.addCoins(results.earnedCoins);
        storage.addStars(results.earnedStars);
        if (!this.isOfficial) {
            storage.completeRound(this.currentGrade, this.currentRound);
        }
        storage.addHistory({
            date: new Date().toLocaleDateString('vi-VN'),
            roundLabel: this.isOfficial ? (this.examInfo.examTitle || 'Thi chính thức') : `Lớp ${this.currentGrade} · Vòng ${this.currentRound}`,
            ...results
        });
        if (window.firebaseService?.user && !window.firebaseService.profile?.isLocked) {
            window.firebaseService.syncStudentProgress({
                displayName: storage.getStudentName(),
                grade: storage.getGrade(),
                stars: storage.getStars(),
                coins: storage.getCoins()
            }).catch(() => {});
        }
        audioManager.playVictory();
        if (typeof app !== 'undefined') {
            app.showResults(results);
        }
    }
}

const examEngine = new ExamEngine();
