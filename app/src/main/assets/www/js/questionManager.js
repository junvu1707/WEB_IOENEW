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
                { q: 'Unscramble the letters: o - c - h - s - o - l', answer: 'school', explain: "The correct vocabulary word is 'school'." },
                { q: 'Arrange the words to make a sentence: [playing / football / are / they / now]', answer: 'They are playing football now.', explain: 'Present continuous structure: Subject + am/is/are + V-ing + time expression.' },
                { q: 'Unscramble the letters: g - n - e - h - l - i - s', answer: 'English', explain: "The correct school subject is 'English'." },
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

    normalizePairs(src) {
        if (Array.isArray(src.pairs) && src.pairs.length) {
            return src.pairs.map(p => {
                if (Array.isArray(p)) return { en: String(p[0] ?? ''), vi: String(p[1] ?? '') };
                return { en: String(p.en ?? p.left ?? p.a ?? ''), vi: String(p.vi ?? p.right ?? p.b ?? '') };
            });
        }
        if (Array.isArray(src.left) && Array.isArray(src.right)) {
            return src.left.map((en, idx) => ({ en: String(en ?? ''), vi: String(src.right[idx] ?? '') }));
        }
        if (Array.isArray(src.options) && src.options.length) {
            return src.options.map(opt => {
                if (opt && typeof opt === 'object') {
                    return { en: String(opt.en ?? opt.left ?? opt.a ?? ''), vi: String(opt.vi ?? opt.right ?? opt.b ?? '') };
                }
                const parts = String(opt).split(/\s*[-–=→:]\s*/);
                return { en: parts[0] || String(opt), vi: parts.slice(1).join(' - ') || '' };
            });
        }
        return [];
    }

    shuffleRightItems(pairs, seed = 1) {
        const items = pairs.map((p, idx) => ({ text: p.vi, originIndex: idx }));
        if (items.length <= 1) return items.map(x => x.text);
        const list = [...items];
        let s = (seed + 1) * 9301 + 49297;
        for (let i = list.length - 1; i > 0; i--) {
            s = (s * 9301 + 49297) % 233280;
            const j = s % (i + 1);
            [list[i], list[j]] = [list[j], list[i]];
        }
        if (list.every((x, idx) => x.originIndex === idx)) {
            list.push(list.shift());
        }
        return list.map(x => x.text);
    }

    shuffleList(items, seed = 1, avoidNormalized = '', joinChar = ' ') {
        const list = items.map((val, idx) => ({ val, originIndex: idx }));
        if (list.length <= 1) return [...items];
        let s = (seed + 1) * 9301 + 49297;
        for (let i = list.length - 1; i > 0; i--) {
            s = (s * 9301 + 49297) % 233280;
            const j = s % (i + 1);
            [list[i], list[j]] = [list[j], list[i]];
        }
        const norm = (arr) => arr.map(x => x.val).join(joinChar).trim().toLowerCase().replace(/\s+/g, ' ').replace(/[.?!]+$/, '');
        const hasDifferentItems = new Set(items.map(x => String(x).toLowerCase())).size > 1;
        if (hasDifferentItems) {
            let guard = 0;
            while ((list.every((x, idx) => x.originIndex === idx) || (avoidNormalized && norm(list) === avoidNormalized)) && guard < list.length) {
                list.push(list.shift());
                guard++;
            }
            if (avoidNormalized && norm(list) === avoidNormalized) {
                const diffIdx = list.findIndex(x => String(x.val).toLowerCase() !== String(list[0].val).toLowerCase());
                if (diffIdx > 0) [list[0], list[diffIdx]] = [list[diffIdx], list[0]];
            }
        }
        return list.map(x => x.val);
    }

    extractArrangeData(src, questionText, correctAnswer, seed = 1) {
        let tokens = [];
        let inlineStyle = null;
        const rawSource = src?.words || src?.tokens || src?.items || src?.elements || src?.parts || src?.options;
        if (Array.isArray(rawSource) && rawSource.length) {
            tokens = rawSource.map(x => String(x ?? '').trim()).filter(Boolean);
        } else if (typeof rawSource === 'string' && rawSource.trim()) {
            tokens = rawSource.split(/\s*[/|,]\s*/).map(x => x.trim()).filter(Boolean);
        }

        const qStr = String(questionText || '');
        const bracketMatch = qStr.match(/\[([^\]]+)\]\s*$/);
        if (bracketMatch && /[\/|,]/.test(bracketMatch[1])) {
            inlineStyle = 'bracket';
            if (!tokens.length) {
                tokens = bracketMatch[1].split(/\s*[\/|,]\s*/).map(x => x.trim()).filter(Boolean);
            }
        } else if (qStr.includes(':')) {
            const colonIdx = qStr.lastIndexOf(':');
            const afterColon = qStr.slice(colonIdx + 1).trim();
            if (/\s*-\s*/.test(afterColon)) {
                const dashParts = afterColon.split(/\s*-\s*/).map(x => x.trim()).filter(Boolean);
                if (dashParts.length >= 2) {
                    inlineStyle = 'dash';
                    if (!tokens.length) tokens = dashParts;
                }
            } else if (/\s*\/\s*/.test(afterColon)) {
                const slashParts = afterColon.split(/\s*\/\s*/).map(x => x.trim()).filter(Boolean);
                if (slashParts.length >= 2) {
                    inlineStyle = 'slash';
                    if (!tokens.length) tokens = slashParts;
                }
            }
        }

        if (!tokens.length && correctAnswer) {
            const cleanAns = String(correctAnswer).trim().replace(/[.?!]+$/, '').trim();
            tokens = cleanAns.includes(' ')
                ? cleanAns.split(/\s+/).filter(Boolean)
                : cleanAns.split('').filter(Boolean);
        }

        const ansStr = String(correctAnswer || '').trim();
        const isLetterMode = tokens.length > 0 && tokens.every(t => t.length === 1) && !ansStr.includes(' ');
        const joinChar = isLetterMode ? '' : ' ';
        const avoidNorm = ansStr.toLowerCase().replace(/\s+/g, ' ').replace(/[.?!]+$/, '').trim();
        const shuffledTokens = this.shuffleList(tokens, seed, avoidNorm, joinChar);

        let displayQuestion = qStr;
        if (shuffledTokens.length) {
            if (inlineStyle === 'bracket') {
                displayQuestion = qStr.replace(/\[[^\]]+\]\s*$/, `[${shuffledTokens.join(' / ')}]`);
            } else if (inlineStyle === 'dash') {
                const colonIdx = qStr.lastIndexOf(':');
                displayQuestion = `${qStr.slice(0, colonIdx + 1)} ${shuffledTokens.join(' - ')}`;
            } else if (inlineStyle === 'slash') {
                const colonIdx = qStr.lastIndexOf(':');
                displayQuestion = `${qStr.slice(0, colonIdx + 1)} ${shuffledTokens.join(' / ')}`;
            }
        }

        return {
            tokens: shuffledTokens,
            joinChar,
            displayQuestion
        };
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
            const rawType = String(src.type || '').trim().toUpperCase();
            const isNoiType = rawType === 'NOI' || rawType === 'MATCHING' || Boolean(src.pairs) || (Array.isArray(src.left) && Array.isArray(src.right));
            const isSxType = rawType === 'SX' || rawType === 'UNSCRAMBLE' || rawType === 'SAPXEP' || rawType === 'ARRANGE';
            const inferredType = isNoiType
                ? 'matching'
                : isSxType
                    ? 'unscramble'
                    : src.type || ((src.audioText || src.audio) && options ? 'listening' : options ? 'mc' : 'fill');

            const item = {
                id: i + 1,
                type: inferredType,
                question: src.question || src.q || `Câu hỏi ${i + 1}`,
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
                item.pairs = this.normalizePairs(src);
                item.rightItems = this.shuffleRightItems(item.pairs, i + round);
            } else if (inferredType === 'unscramble') {
                item.correctAnswer = String(src.correctAnswer ?? src.answer ?? '');
                const arrange = this.extractArrangeData(src, item.question, item.correctAnswer, i + round);
                item.question = arrange.displayQuestion;
                item.arrangeTokens = arrange.tokens;
                item.arrangeJoinChar = arrange.joinChar;
                item.arrangeSelected = [];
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
                question: template.q,
                explain: `${template.explain} (Chặng: ${stage.name})`,
                userAnswer: null,
                isFlagged: false,
                sourceFile: fileCode
            };

            if (typeKey === 'mc' || typeKey === 'listening') {
                qItem.options = [...template.options];
                qItem.correctIndex = template.correct;
                qItem.audioText = template.audioText || null;
            } else if (typeKey === 'unscramble') {
                qItem.correctAnswer = template.answer;
                const arrange = this.extractArrangeData(template, qItem.question, template.answer, i + round);
                qItem.question = arrange.displayQuestion;
                qItem.arrangeTokens = arrange.tokens;
                qItem.arrangeJoinChar = arrange.joinChar;
                qItem.arrangeSelected = [];
            } else if (typeKey === 'fill') {
                qItem.correctAnswer = template.answer;
            } else if (typeKey === 'matching') {
                qItem.pairs = template.pairs;
                qItem.rightItems = this.shuffleRightItems(template.pairs, i + round);
            }

            questions.push(qItem);
        }

        return questions;
    }
}

const questionManager = new QuestionManager();
