class QuestionManager {
    constructor() {
        // Template question bank across grades and question types
        this.templates = {
            mc: [
                { q: "Choose the correct word: My mother is a _____ in a big hospital.", options: ["doctor", "teacher", "driver", "farmer"], correct: 0, explain: "Hospital implies working as a doctor or nurse." },
                { q: "What time _____ you get up every morning?", options: ["do", "does", "are", "is"], correct: 0, explain: "Subject 'you' takes auxiliary verb 'do' in present simple interrogative." },
                { q: "There are four _____ in my family: dad, mom, sister and me.", options: ["people", "peoples", "person", "child"], correct: 0, explain: "'People' is the irregular plural form of 'person'." },
                { q: "Which word has a different underlined sound?", options: ["cat", "hat", "map", "name"], correct: 3, explain: "'Name' has long /eɪ/, while cat, hat, map have short /æ/." },
                { q: "He is interested _____ learning English and playing guitar.", options: ["in", "on", "at", "with"], correct: 0, explain: "The preposition 'interested' is always followed by 'in'." },
                { q: "If it rains tomorrow, we _____ stay at home.", options: ["will", "would", "did", "are"], correct: 0, explain: "First conditional uses 'will + verb' in the main clause." },
                { q: "She speaks English very _____.", options: ["fluent", "fluently", "fluency", "more fluent"], correct: 1, explain: "Adverb 'fluently' modifies the verb 'speaks'." },
                { q: "How _____ is this green backpack? - It's 250,000 VND.", options: ["many", "much", "long", "old"], correct: 1, explain: "Asking for price requires 'How much'." }
            ],
            unscramble: [
                { q: "Unscramble the letters: o - c - h - o - o - l", answer: "school", explain: "The correct vocabulary word is 'school'." },
                { q: "Arrange the words to make a sentence: [playing / football / are / they / now]", answer: "They are playing football now.", explain: "Present continuous structure: Subject + am/is/are + V-ing + time expression." },
                { q: "Unscramble the letters: e - n - g - l - i - s - h", answer: "English", explain: "The correct school subject is 'English'." },
                { q: "Arrange the words to make a sentence: [like / I / apples / eating / fresh]", answer: "I like eating fresh apples.", explain: "Verb 'like' can be followed by V-ing or to-infinitive." }
            ],
            fill: [
                { q: "Complete the sentence: Pleas_ op_n your book.", answer: "e, e", explain: "Spelling of 'Please open'." },
                { q: "Fill in the missing preposition: She was born _____ Ha Noi _____ 2012.", answer: "in, in", explain: "Use 'in' for cities/countries and years." },
                { q: "Complete the word: H_ll_! Nice to meet you.", answer: "e, o", explain: "Greeting word 'Hello'." },
                { q: "Fill in the blank: He is taller _____ his younger brother.", answer: "than", explain: "Comparative adjectives are followed by 'than'." }
            ],
            matching: [
                { q: "Match English words with Vietnamese meanings:", pairs: [ { en: "Teacher", vi: "Giáo viên" }, { en: "Hospital", vi: "Bệnh viện" }, { en: "Library", vi: "Thư viện" }, { en: "Computer", vi: "Máy tính" } ], explain: "Standard vocabulary matching pairs." }
            ],
            listening: [
                { q: "Listen and choose the correct word you hear:", audioText: "umbrella", options: ["umbrella", "camera", "banana", "guitar"], correct: 0, explain: "The audio pronounced 'umbrella'." },
                { q: "Listen to the dialogue and answer: What is her favorite subject?", audioText: "My favorite subject is English.", options: ["Math", "English", "Science", "History"], correct: 1, explain: "She explicitly stated her favorite subject is English." }
            ]
        };
    }

    getQuestions(grade, round, count = 30) {
        let questions = [];
        const types = ['mc', 'unscramble', 'fill', 'matching', 'listening'];

        // Grade 1 default 100 questions rule adaptation
        if (grade === 1 && count === 30) {
            count = 100;
        }

        for (let i = 0; i < count; i++) {
            const typeKey = types[i % types.length];
            const pool = this.templates[typeKey];
            const template = pool[i % pool.length];

            let qItem = {
                id: i + 1,
                type: typeKey,
                question: `[Khối ${grade} - Vòng ${round}] ${template.q}`,
                explain: template.explain,
                userAnswer: null,
                isFlagged: false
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
