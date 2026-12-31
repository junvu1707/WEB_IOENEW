class StorageManager {
    constructor() {
        this.STORAGE_KEY = 'olyenglish_ioe_data_v1';
        this.data = this.load();
    }

    load() {
        const defaultData = {
            grade: 5,
            coins: 500,
            unlockedRounds: {
                // grade -> [round numbers unlocked]
                // 1-3 unlocked by default for all grades
            },
            vipUnlocked: false,
            history: [],
            inventory: []
        };
        try {
            const raw = localStorage.getItem(this.STORAGE_KEY);
            if (raw) {
                return JSON.parse(raw);
            }
        } catch (e) {
            console.error('Error loading localStorage', e);
        }
        return defaultData;
    }

    save() {
        try {
            localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.data));
        } catch (e) {
            console.error('Error saving localStorage', e);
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
        return this.data.coins || 500;
    }

    addCoins(amount) {
        this.data.coins = (this.data.coins || 500) + amount;
        this.save();
    }

    deductCoins(amount) {
        if (this.data.coins >= amount) {
            this.data.coins -= amount;
            this.save();
            return true;
        }
        return false;
    }

    isRoundUnlocked(grade, round) {
        if (round <= 3) return true;
        if (this.data.vipUnlocked) return true;
        const key = `g_${grade}_r_${round}`;
        return !!(this.data.unlockedRounds && this.data.unlockedRounds[key]);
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

    addToInventory(item) {
        if (!this.data.inventory) this.data.inventory = [];
        if (!this.data.inventory.includes(item)) {
            this.data.inventory.push(item);
            this.save();
        }
    }
}

const storage = new StorageManager();
