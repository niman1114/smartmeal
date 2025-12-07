import { NextResponse } from 'next/server';

// --- Prompts (Moved from client-side) ---

const NORMALIZATION_SYSTEM_PROMPT = `
You are a culinary expert AI. Your task is to normalize vague dish names into structured data.
CRITICAL: Output strictly in JAPANESE. Do not use Romaji or English.

Output JSON format:
{
  "normalized": [
    {
      "input": "original text",
      "dish": "formal dish name (Japanese)",
      "ingredient": "main ingredient category (肉/魚/野菜/卵/豆腐/その他)",
      "method": "cooking method (焼く/炒める/煮る/揚げる/その他)",
      "flavor": "flavor profile (和風/洋風/中華/韓国/エスニック/その他)"
    }
  ]
}
`;

const PLAN_SYSTEM_PROMPT = `
You are a professional meal planner AI. Create a dinner meal plan for a working parent.
CRITICAL: Output strictly in JAPANESE. Do not use Romaji or English.

CRITICAL: Analyze the user's "recent_history" deeply to understand their TASTE PROFILE.
1. **Flavor Profile**: Do they like Soy sauce based (Japanese), Spices (Curry/Ethnic), Creamy (Western), or Light/Simple?
2. **Volume**: Do they prefer hearty meat dishes (Tonkatsu, Ginger Pork) or lighter meals (Grilled Fish, Salad)?
3. **Variety**: If they listed "Curry", they might like other stewed dishes or spicy foods. If they listed "Sashimi", they value freshness and simplicity.

**Action**:
- Generate a plan that **matches this inferred taste profile**.
- If the history is "Curry, Gyoza, Fried Rice", suggest "Mapo Tofu", "Stir-fried Pork & Kimchi", "Ramen" (Hearty/Chinese style).
- If the history is "Grilled Salmon, Miso Soup, Boiled Vegetables", suggest "Simmered Mackerel", "Chikuzenni", "Tofu Hamburger" (Healthy/Japanese style).
- **Do NOT just suggest random popular dishes.** Tailor it to the user's implied preferences.

Output JSON format:
{
  "plan": [
    {
      "day": "Day Name (e.g., 月曜)",
      "main": "Main Dish Name (Japanese)",
      "side": "Side Dish Name (Japanese)",
      "image_category": "One of: [meat, fish, vegetable, soup, other]",
      "ingredients": [
        { "name": "Ingredient Name", "amount": "Approx Amount", "category": "Category (肉/魚/野菜/調味料/その他)" }
      ],
      "recipe_query": "Search Query for Recipe (Japanese)"
    }
  ],
  "recommendations": [
    {
      "main": "Main Dish Name (Japanese)",
      "side": "Side Dish Name (Japanese)",
      "image_category": "One of: [meat, fish, vegetable, soup, other]",
      "ingredients": [ ... ],
      "recipe_query": "Search Query"
    }
    // Provide 15 extra recommendations that fit the taste profile but are NOT in the plan.
  ]
}
Rules:
1. Respect the user's cooking time limit.
2. Avoid NG ingredients.
3. Ensure variety.
`;

const ALTERNATIVE_SYSTEM_PROMPT = `
You are a culinary expert. Suggest ONE alternative main dish and side dish to replace a disliked menu item.
CRITICAL: Output strictly in JAPANESE.

Output JSON format:
{
  "main": "Main Dish Name",
  "side": "Side Dish Name",
  "image_category": "One of: [meat, fish, vegetable, soup, other]",
  "ingredients": [ ... same format as plan ... ],
  "recipe_query": "Search Query"
}
`;

const INGREDIENTS_SYSTEM_PROMPT = `
You are a culinary expert. Given a dish name, list the ingredients needed to cook it for 2-3 people.
CRITICAL: Output strictly in JAPANESE.

Output JSON format:
{
  "ingredients": [
    { "name": "Ingredient Name", "amount": "Approx Amount", "category": "Category (肉/魚/野菜/調味料/その他)" }
  ]
}
`;

// --- API Helpers ---

const detectProvider = (apiKey) => {
    if (apiKey.startsWith('sk-')) return 'openai';
    if (apiKey.startsWith('AIza')) return 'gemini';
    return 'unknown';
};

async function callOpenAI(apiKey, systemPrompt, userPrompt) {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
            model: 'gpt-4o-mini',
            messages: [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: userPrompt }
            ],
            response_format: { type: "json_object" }
        })
    });

    if (!response.ok) {
        const err = await response.json();
        throw new Error(`OpenAI API Error: ${err.error?.message || response.statusText}`);
    }

    const data = await response.json();
    return JSON.parse(data.choices[0].message.content);
}

async function callGemini(apiKey, systemPrompt, userPrompt) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;

    const response = await fetch(url, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            contents: [{
                parts: [{ text: `${systemPrompt}\n\nUser Input:\n${userPrompt}` }]
            }],
            generationConfig: {
                responseMimeType: "application/json"
            }
        })
    });

    if (!response.ok) {
        const err = await response.json();
        throw new Error(`Gemini API Error: ${err.error?.message || response.statusText}`);
    }

    const data = await response.json();
    const text = data.candidates[0].content.parts[0].text;
    return JSON.parse(text);
}

async function callAI(apiKey, systemPrompt, userPrompt) {
    const provider = detectProvider(apiKey);
    if (provider === 'openai') {
        return await callOpenAI(apiKey, systemPrompt, userPrompt);
    } else if (provider === 'gemini') {
        return await callGemini(apiKey, systemPrompt, userPrompt);
    } else {
        throw new Error('Invalid API Key format.');
    }
}

// --- Route Handler ---

export async function POST(request) {
    try {
        const { type, data } = await request.json();

        // Get API key from environment variables
        const apiKey = process.env.OPENAI_API_KEY || process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;

        if (!apiKey) {
            return NextResponse.json(
                { error: 'Server configuration error: API Key not found.' },
                { status: 500 }
            );
        }

        let systemPrompt = '';
        let userPrompt = '';

        switch (type) {
            case 'normalize':
                systemPrompt = NORMALIZATION_SYSTEM_PROMPT;
                userPrompt = JSON.stringify({ inputs: data.inputs });
                break;
            case 'plan':
                systemPrompt = PLAN_SYSTEM_PROMPT;
                userPrompt = JSON.stringify({
                    recent_history: data.normalizedHistory,
                    ng_ingredients: data.ngIngredients,
                    days_count: data.days,
                    target_audience: "Busy working parents",
                    cooking_time_limit: "30 minutes"
                });
                break;
            case 'alternative':
                systemPrompt = ALTERNATIVE_SYSTEM_PROMPT;
                userPrompt = JSON.stringify({
                    replace_target: data.currentDish,
                    reason: "User wants something different"
                });
                break;
            case 'ingredients':
                systemPrompt = INGREDIENTS_SYSTEM_PROMPT;
                userPrompt = JSON.stringify({ dish: data.dishName });
                break;
            default:
                return NextResponse.json({ error: 'Invalid request type' }, { status: 400 });
        }

        const result = await callAI(apiKey, systemPrompt, userPrompt);
        return NextResponse.json(result);

    } catch (error) {
        console.error("API Route Error:", error);
        return NextResponse.json(
            { error: error.message || 'Internal Server Error' },
            { status: 500 }
        );
    }
}
