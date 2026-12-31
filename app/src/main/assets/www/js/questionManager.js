class QuestionManager {
    constructor() {
        this.fileCache = new Map();
        this.stages = [
            { id: 1, code: 'c1', name: 'Xuất phát', start: 1, end: 4 },
            { id: 2, code: 'c2', name: 'Ôn luyện cấp trường', start: 5, end: 8 },
            { id: 3, code: 'c3', name: 'Ôn luyện cấp phường', start: 9, end: 12 },
            { id: 4, code: 'c4', name: 'Ôn luyện cấp tỉnh', start: 13, end: 16 },
            { id: 5, code: 'c5', name: 'Chinh phục đỉnh cao (Quốc gia)', start: 17, end: 20 }
        ];

        this.templates = {
            mc: [
                { q: 'Choose the correct word: My mother is a _____ in a big hospital.', options: ['doctor', 'teacher', 'driver', 'farmer'], correct: 0, explain: 'Hospital implies working as a doctor or nurse.' },
                { q: 'What time _____ you get up every morning?', options: ['do', 'does', 'are', 'is'], correct: 0, explain: "Subject 'you' takes auxiliary verb 'do' in present simple interrogative." },
                { q: 'There are four _____ in my family: dad, mom, sister and me.', options: ['people', 'peoples', 'person', 'child'], correct: 0, explain: "'People' is the irregular plural form of 'person'." },
                { q: 'Which word has a different underlined sound?', options: ['cat', 'hat', 'map', 'name'], correct: 3, explain: "'Name' has long /eɪ/, while cat, hat, map have short /æ/." },
                { q: 'He is interested _____ learning English and playing guitar.', options: ['in', 'on', 'at', 'with'], correct: 0, explain: "The preposition 'interested' is always followed by 'in'." },
                { q: 'If it rains tomorrow, we _____ stay at home.', options: ['will', 'would', 'did', 'are'], correct: 0, explain: "First conditional uses 'will + verb' in the main clause." },
                { q: 'She speaks English very _____.', options: ['fluent', 'fluently', 'fluency', 'more fluent'], correct: 1, explain: "Adverb 'fluently' modifies the verb 'speaks'." },
                { q: "How _____ is this green backpack? - It's 250,000 VND.", options: ['many', 'much', 'long', 'old'], correct: 1, explain: "Asking for price requires 'How much'." }
            ],
            unscramble: [
                { q: 'Unscramble the letters: o - c - h - o - o - l', answer: 'school', explain: "The correct vocabulary word is 'school'." },
                { q: 'Arrange the words to make a sentence: [playing / football / are / they / now]', answer: 'They are playing football now.', explain: 'Present continuous structure: Subject + am/is/are + V-ing + time expression.' },
                { q: 'Unscramble the letters: e - n - g - l - i - s - h', answer: 'English', explain: "The correct school subject is 'English'." },
                { q: 'Arrange the words to make a sentence: [like / I / apples / eating / fresh]', answer: 'I like eating fresh apples.', explain: "Verb 'like' can be followed by V-ing or to-infinitive." }
            ],
            fill: [
                { q: 'Complete the sentence: Pleas_ op_n your book.', answer: 'e, e', explain: "Spelling of 'Please open'." },
                { q: 'Fill in the missing preposition: She was born _____ Ha Noi _____ 2012.', answer: 'in, in', explain: "Use 'in' for cities/countries and years." },
                { q: 'Complete the word: H_ll_! Nice to meet you.', answer: 'e, o', explain: "Greeting word 'Hello'." },
                { q: 'Fill in the blank: He is taller _____ his younger brother.', answer: 'than', explain: "Comparative adjectives are followed by 'than'." }
            ],
            matching: [
                { q: 'Match English words with Vietnamese meanings:', pairs: [{ en: 'Teacher', vi: 'Giáo viên' }, { en: 'Hospital', vi: 'Bệnh viện' }, { en: 'Library', vi: 'Thư viện' }, { en: 'Computer', vi: 'Máy tính' }], explain: 'Standard vocabulary matching pairs.' }
            ],
            listening: [
                { q: 'Listen and choose the correct word you hear:', audioText: 'umbrella', options: ['umbrella', 'camera', 'banana', 'guitar'], correct: 0, explain: "The audio pronounced 'umbrella'." },
                { q: 'Listen to the dialogue and answer: What is her favorite subject?', audioText: 'My favorite subject is English.', options: ['Math', 'English', 'Science', 'History'], correct: 1, explain: 'She explicitly stated her favorite subject is English.' }
            ]
        };
    }

    getStageForRound(round) {
        return this.stages.find(s => round >= s.start && round <= s.end) || this.stages[0];
    }

    getExamFileCode(grade, round) {
        const stage = this.getStageForRound(round);
        return `l${grade}${stage.code}`;
    }

    async fetchExamFile(fileCode) {
        if (this.fileCache.has(fileCode)) {
            return this.fileCache.get(fileCode);
        }

        const candidatePaths = [
            `./data/${fileCode}.json`,
            `./de/${fileCode}.json`,
            `./${fileCode}.json`
        ];

        for (const url of candidatePaths) {
            try {
                const res = await fetch(url);
                if (!res.ok) continue;
                const contentType = res.headers.get('content-type') || '';
                if (!contentType.includes('json') && !contentType.includes('text/plain')) continue;
                const payload = await res.json();
                this.fileCache.set(fileCode, payload);
                return payload;
            } catch {
                // Ignore missing file and try next candidate
            }
        }

        this.fileCache.set(fileCode, null);
        return null;
    }

    normalizeExternalQuestions(payload, grade, round, count, fileCode) {
        let rawList = [];
        if (Array.isArray(payload)) {
            rawList = payload;
        } else if (payload && typeof payload === 'object') {
            if (payload.rounds && Array.isArray(payload.rounds[round])) {
                rawList = payload.rounds[round];
            } else if (Array.isArray(payload.questions)) {
                rawList = payload.questions;
            } else if (Array.isArray(payload.data)) {
                rawList = payload.data;
            }
        }

        if (!rawList.length) return null;

        const offsetIndex = (round - 1) % 4;
        const chunkStart = rawList.length >= count * 4 ? offsetIndex * count : 0;
        const sliced = [];
        for (let i = 0; i < count; i++) {
            const src = rawList[(chunkStart + i) % rawList.length];
            const options = src.options || src.choices || null;
            const inferredType = src.type || (src.pairs ? 'matching' : (src.audioText || src.audio) && options ? 'listening' : options ? 'mc' : 'fill');

            const item = {
                id: i + 1,
                type: inferredType,
                question: src.question || src.q || `[${fileCode.toUpperCase()} - Vòng ${round}] Câu hỏi ${i + 1}`,
                explain: src.explain || src.explanation || 'Xem lại kiến thức trọng tâm của vòng học.',
                userAnswer: null,
                isFlagged: false,
                sourceFile: fileCode
            };

            if (inferredType === 'mc' || inferredType === 'listening') {
                item.options = Array.isArray(options) ? [...options] : ['A', 'B', 'C', 'D'];
                item.correctIndex = typeof src.correctIndex === 'number'
                    ? src.correctIndex
                    : typeof src.correct === 'number'
                        ? src.correct
                        : 0;
                item.audioText = src.audioText || src.audio || null;
            } else if (inferredType === 'matching') {
                item.pairs = Array.isArray(src.pairs) ? src.pairs : [];
            } else {
                item.correctAnswer = String(src.correctAnswer ?? src.answer ?? '');
            }

            sliced.push(item);
        }

        return sliced;
    }

    async loadQuestions(grade, round, count = 30) {
        const fileCode = this.getExamFileCode(grade, round);
        const externalData = await this.fetchExamFile(fileCode);
        if (externalData) {
            const normalized = this.normalizeExternalQuestions(externalData, grade, round, count, fileCode);
            if (normalized && normalized.length) {
                return normalized;
            }
        }
        return this.getQuestions(grade, round, count);
    }

    getQuestions(grade, round, count = 30) {
        const fileCode = this.getExamFileCode(grade, round);
        const stage = this.getStageForRound(round);
        const questions = [];
        const types = ['mc', 'unscramble', 'fill', 'matching', 'listening'];

        if (grade === 1 && count === 30) {
            count = 100;
        }

        for (let i = 0; i < count; i++) {
            const typeKey = types[(i + round) % types.length];
            const pool = this.templates[typeKey];
            const template = pool[(i + round) % pool.length];

            const qItem = {
                id: i + 1,
                type: typeKey,
                question: `[Lớp ${grade} · Vòng ${round} · ${fileCode}] ${template.q}`,
                explain: `${template.explain} (Chặng: ${stage.name})`,
                userAnswer: null,
                isFlagged: false,
                sourceFile: fileCode
            };

            if (typeKey === 'mc' || typeKey === 'listening') {
                qItem.options = [...template.options];
                qItem.correctIndex = template.correct;
                qItem.audioText = template.audioText || null;
            } else if (typeKey === 'unscramble' || typeKey === 'fill') {
                qItem.correctAnswer = template.answer;
            } else if (typeKey === 'matching') {
                qItem.pairs = template.pairs;
            }

            questions.push(qItem);
        }

        return questions;
    }
}

const questionManager = new QuestionManager();
