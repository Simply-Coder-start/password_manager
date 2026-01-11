/**
 * GeneratorHistory.js
 * Handles data fetching and persistence for history items.
 * Integrates with OneVaultAPI mock/bridge.
 */

class GeneratorHistory {
    constructor() {
        // In-memory cache for demo
        this.cache = [];
    }

    async save(item) {
        // item: { value, type, strength }
        try {
            // Mock API call
            // const res = await fetch('/api/v1/generator/save', { 
            //    method: 'POST', body: JSON.stringify(item) 
            // });
            // For now, we simulate backend encryption delay and storage
            console.log("Encryption & Save Triggered", item);

            await new Promise(r => setTimeout(r, 200));

            const newItem = {
                id: crypto.randomUUID(),
                ...item,
                timestamp: new Date()
            };

            this.cache.unshift(newItem);
            if (this.cache.length > 20) this.cache.pop();

            return newItem;
        } catch (e) {
            console.error("Save failed", e);
            return null;
        }
    }

    async fetch() {
        try {
            // const res = await fetch('/api/v1/generator/history');
            // Mock
            return this.cache;
        } catch (e) {
            return [];
        }
    }

    async clear() {
        this.cache = [];
        return true;
    }
}

window.GeneratorHistory = new GeneratorHistory();
