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

    startExam(questions, isOfficial = false, examInfo = {}, round = 1, grade = 5) {
        this.questions = questions;
        this.currentIndex = 0;
        this.timeLeft = 30 * 60;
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
        if (timerDisplay) timerDisplay.textContent = '30:00';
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

    calculateResults() {
        let correctCount = 0;
        this.questions.forEach(q => {
            if (q.type === 'mc' || q.type === 'listening') {
                if (q.userAnswer === q.correctIndex) correctCount++;
            } else if (q.type === 'unscramble' || q.type === 'fill') {
                if (q.userAnswer && q.userAnswer.trim().toLowerCase() === q.correctAnswer.toLowerCase()) correctCount++;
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
        audioManager.playVictory();
        if (typeof app !== 'undefined') {
            app.showResults(results);
        }
    }
}

const examEngine = new ExamEngine();
