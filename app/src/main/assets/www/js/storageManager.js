class StorageManager {
    constructor() {
        this.STORAGE_KEY = 'olyenglish_kids_data_v2';
        this.LEGACY_KEY = 'olyenglish_ioe_data_v1';
        this.data = this.load();
    }

    createDefaultData() {
        return {
            studentName: 'BẢO NAM',
            grade: 5,
            coins: 1500,
            stars: 240,
            unlockedRounds: {
                g_5_r_1: true,
                g_5_r_2: true
            },
            completedRounds: {
                g_5_r_1: true
            },
            vipUnlocked: false,
            history: [],
            inventory: [],
            equippedItems: []
        };
    }

    load() {
        const defaults = this.createDefaultData();
        try {
            const raw = localStorage.getItem(this.STORAGE_KEY) || localStorage.getItem(this.LEGACY_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                return {
                    ...defaults,
                    ...parsed,
                    unlockedRounds: { ...defaults.unlockedRounds, ...(parsed.unlockedRounds || {}) },
                    completedRounds: { ...defaults.completedRounds, ...(parsed.completedRounds || {}) },
                    inventory: Array.isArray(parsed.inventory) ? parsed.inventory : [],
                    equippedItems: Array.isArray(parsed.equippedItems) ? parsed.equippedItems : [],
                    history: Array.isArray(parsed.history) ? parsed.history : []
                };
            }
        } catch (e) {
            console.error('Error loading localStorage', e);
        }
        return defaults;
    }

    save() {
        try {
            localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.data));
        } catch (e) {
            console.error('Error saving localStorage', e);
        }
    }

    getStudentName() {
        return this.data.studentName || 'BẢO NAM';
    }

    setStudentName(name) {
        const cleaned = (name || '').trim();
        if (cleaned) {
            this.data.studentName = cleaned.toUpperCase();
            this.save();
        }
    }

    getGrade() {
        return this.data.grade || 5;
    }

    setGrade(grade) {
        this.data.grade = grade;
        this.save();
    }

    getCoins() {
        return typeof this.data.coins === 'number' ? this.data.coins : 1500;
    }

    addCoins(amount) {
        this.data.coins = this.getCoins() + amount;
        this.save();
    }

    deductCoins(amount) {
        if (this.getCoins() >= amount) {
            this.data.coins = this.getCoins() - amount;
            this.save();
            return true;
        }
        return false;
    }

    getStars() {
        return typeof this.data.stars === 'number' ? this.data.stars : 240;
    }

    addStars(amount) {
        this.data.stars = this.getStars() + amount;
        this.save();
    }

    getLevel() {
        return Math.max(1, Math.floor(this.getStars() / 80));
    }

    getLevelProgress() {
        return Math.min(100, Math.round(((this.getStars() % 80) / 80) * 100));
    }

    isRoundCompleted(grade, round) {
        return !!(this.data.completedRounds && this.data.completedRounds[`g_${grade}_r_${round}`]);
    }

    completeRound(grade, round) {
        if (!this.data.completedRounds) this.data.completedRounds = {};
        this.data.completedRounds[`g_${grade}_r_${round}`] = true;
        if (round < 20) {
            this.unlockRound(grade, round + 1);
        }
        this.save();
    }

    isRoundUnlocked(grade, round) {
        if (round <= 2) return true;
        if (this.data.vipUnlocked) return true;
        if (this.isRoundCompleted(grade, round - 1)) return true;
        return !!(this.data.unlockedRounds && this.data.unlockedRounds[`g_${grade}_r_${round}`]);
    }

    getCurrentActiveRound(grade) {
        for (let r = 1; r <= 20; r++) {
            if (this.isRoundUnlocked(grade, r) && !this.isRoundCompleted(grade, r)) {
                return r;
            }
        }
        return 20;
    }

    unlockRound(grade, round) {
        if (!this.data.unlockedRounds) this.data.unlockedRounds = {};
        this.data.unlockedRounds[`g_${grade}_r_${round}`] = true;
        this.save();
    }

    unlockAllVip() {
        this.data.vipUnlocked = true;
        this.save();
    }

    addHistory(record) {
        if (!this.data.history) this.data.history = [];
        this.data.history.unshift(record);
        if (this.data.history.length > 50) this.data.history.pop();
        this.save();
    }

    getHistory() {
        return this.data.history || [];
    }

    getInventory() {
        return this.data.inventory || [];
    }

    hasItem(item) {
        return this.getInventory().includes(item);
    }

    addToInventory(item) {
        if (!this.data.inventory) this.data.inventory = [];
        if (!this.data.inventory.includes(item)) {
            this.data.inventory.push(item);
            this.save();
        }
    }

    getEquippedItems() {
        return this.data.equippedItems || [];
    }

    toggleEquipItem(item) {
        if (!this.data.equippedItems) this.data.equippedItems = [];
        const idx = this.data.equippedItems.indexOf(item);
        if (idx >= 0) {
            this.data.equippedItems.splice(idx, 1);
        } else {
            this.data.equippedItems.push(item);
        }
        this.save();
    }
}

const storage = new StorageManager();
