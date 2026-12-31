class ExamEngine {
    constructor() {
        this.questions = [];
        this.currentIndex = 0;
        this.timeLeft = 30 * 60; // 30 minutes in seconds
        this.timerInterval = null;
        this.isOfficial = false;
        this.violationCount = 0;
        this.examInfo = {};
        this.startTime = null;
    }

    startExam(questions, isOfficial = false, examInfo = {}) {
        this.questions = questions;
        this.currentIndex = 0;
        this.timeLeft = 30 * 60;
        this.isOfficial = isOfficial;
        this.examInfo = examInfo;
        this.violationCount = 0;
        this.startTime = Date.now();

        this.startTimer();
        this.setupAntiCheat();
    }

    startTimer() {
        if (this.timerInterval) clearInterval(this.timerInterval);
        const timerDisplay = document.getElementById('timerDisplay');
        const timerContainer = document.getElementById('timerContainer');

        this.timerInterval = setInterval(() => {
            this.timeLeft--;
            const mins = Math.floor(this.timeLeft / 60);
            const secs = this.timeLeft % 60;
            if (timerDisplay) {
                timerDisplay.textContent = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
            }

            // Warning red color if under 5 minutes
            if (this.timeLeft < 300) {
                if (timerContainer) timerContainer.classList.add('bg-rose-50', 'border-rose-300', 'text-rose-600');
            }

            if (this.timeLeft <= 0) {
                clearInterval(this.timerInterval);
                this.submitExam(true); // Auto submit when time runs out
            }
        }, 1000);
    }

    setupAntiCheat() {
        if (!this.isOfficial) return;
        window.onblur = () => {
            this.violationCount++;
            if (this.violationCount >= 3) {
                alert('⚠️ Bạn đã rời khỏi màn hình thi quá 3 lần. Hệ thống sẽ tự động nộp bài!');
                this.submitExam(true);
            } else {
                alert(`⚠️ Cảnh báo gian lận (${this.violationCount}/3): Vui lòng không chuyển tab hoặc rời khỏi cửa sổ thi!`);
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
        // Scale score to IOE 2000 max points
        const score = Math.round((correctCount / total) * 2000);
        const timeTakenSecs = Math.floor((Date.now() - this.startTime) / 1000);
        const mins = Math.floor(timeTakenSecs / 60);
        const secs = timeTakenSecs % 60;
        const timeStr = `${mins}:${secs.toString().padStart(2, '0')}`;

        let rankingTitle = "Bé nỗ lực";
        if (score >= 1900) rankingTitle = "🌟 Thần đồng Tiếng Anh (Giải Nhất)";
        else if (score >= 1700) rankingTitle = "🏅 Siêu sao Ngữ pháp";
        else if (score >= 1500) rankingTitle = "🎖️ Cao thủ Từ vựng";
        else if (score >= 1000) rankingTitle = "🏆 Sĩ tử Chăm chỉ";

        return {
            score,
            correctCount,
            total,
            timeStr,
            rankingTitle,
            isOfficial: this.isOfficial,
            examInfo: this.examInfo
        };
    }

    submitExam(isAuto = false) {
        this.stopTimer();
        const results = this.calculateResults();
        storage.addCoins(100); // Reward 100 coins per completed exam
        storage.addHistory({
            date: new Date().toLocaleDateString('vi-VN'),
            ...results
        });
        audioManager.playVictory();
        if (typeof app !== 'undefined') {
            app.showResults(results);
        }
    }
}

const examEngine = new ExamEngine();
