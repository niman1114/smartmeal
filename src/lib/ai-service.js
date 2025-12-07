import { MOCK_NORMALIZED, MOCK_PLAN, MOCK_ALTERNATIVES } from './mock-data';

// Helper to simulate API delay
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// --- API Proxy Caller ---

async function callProxy(type, data) {
    const response = await fetch('/api/ai', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ type, data })
    });

    if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || 'API Request Failed');
    }

    return await response.json();
}

// --- Exported Functions ---

export async function normalizeDishes(inputs, apiKey = '') {
    // Note: apiKey param is kept for compatibility but ignored for real calls
    // If we want to support local mock fallback without env vars, we can check for a flag or just try the API.
    // For now, let's assume if the API call fails (e.g. no env var), we fall back to mock.

    try {
        const result = await callProxy('normalize', { inputs });
        return result.normalized;
    } catch (e) {
        console.warn("API Error (falling back to mock):", e);
        // Fallback to mock
        await delay(1000);
        return inputs.map((input) => {
            const mock = MOCK_NORMALIZED.find(m => m.input === input);
            if (mock) return mock;
            return {
                input,
                dish: input,
                ingredient: "その他",
                method: "不明",
                flavor: "不明"
            };
        });
    }
}

export async function getDishIngredients(dishName, apiKey = '') {
    try {
        const result = await callProxy('ingredients', { dishName });
        return result.ingredients;
    } catch (e) {
        console.warn("API Error (falling back to mock):", e);
        await delay(1000);
        return [
            { name: "豚肉", amount: "200g", category: "肉" },
            { name: "玉ねぎ", amount: "1個", category: "野菜" }
        ];
    }
}

export async function generateMealPlan(normalizedHistory, ngIngredients, days, apiKey = '') {
    try {
        const result = await callProxy('plan', {
            normalizedHistory,
            ngIngredients,
            days
        });

        const dayNames = ["月曜", "火曜", "水曜", "木曜", "金曜", "土曜", "日曜"];
        const plan = result.plan.map((p, i) => ({
            ...p,
            day: dayNames[i % 7],
            image_category: p.image_category || "other"
        }));

        const recommendations = (result.recommendations || []).map(r => ({
            ...r,
            image_category: r.image_category || "other"
        }));

        return { plan, recommendations };

    } catch (e) {
        console.warn("API Error (falling back to mock):", e);
        await delay(1500);
        // Fallback logic
        const plan = [];
        for (let i = 0; i < days; i++) {
            const dayPlan = { ...MOCK_PLAN[i % MOCK_PLAN.length] };
            const dayNames = ["月曜", "火曜", "水曜", "木曜", "金曜", "土曜", "日曜"];
            dayPlan.day = dayNames[i % 7];
            if (!dayPlan.image_category) {
                if (dayPlan.main.includes("鶏") || dayPlan.main.includes("肉")) dayPlan.image_category = "meat";
                else if (dayPlan.main.includes("魚") || dayPlan.main.includes("サバ")) dayPlan.image_category = "fish";
                else dayPlan.image_category = "vegetable";
            }
            plan.push(dayPlan);
        }
        const recommendations = MOCK_ALTERNATIVES.map(alt => ({
            ...alt,
            image_category: "meat"
        }));
        return { plan, recommendations };
    }
}

export async function getAlternativeDish(currentDish, apiKey = '') {
    try {
        const result = await callProxy('alternative', { currentDish });
        return {
            ...result,
            image_category: result.image_category || "other"
        };
    } catch (e) {
        console.warn("API Error (falling back to mock):", e);
        await delay(800);
        const random = MOCK_ALTERNATIVES[Math.floor(Math.random() * MOCK_ALTERNATIVES.length)];
        return { ...random, image_category: "meat" };
    }
}
