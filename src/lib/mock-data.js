export const MOCK_NORMALIZED = [
    {
        input: "なんか魚焼いたやつ",
        dish: "鮭の塩焼き",
        ingredient: "魚",
        method: "焼く",
        flavor: "和風"
    },
    {
        input: "生姜焼き",
        dish: "豚の生姜焼き",
        ingredient: "豚",
        method: "炒める",
        flavor: "和風"
    }
];

export const MOCK_PLAN = [
    {
        day: "月曜",
        main: "鶏の照り焼き",
        side: "ほうれん草のおひたし",
        ingredients: [
            { name: "鶏もも肉", amount: "300g", category: "肉" },
            { name: "ほうれん草", amount: "1束", category: "野菜" },
            { name: "醤油", amount: "適量", category: "調味料" }
        ],
        recipe_query: "鶏の照り焼き レシピ"
    },
    {
        day: "火曜",
        main: "サバの味噌煮",
        side: "冷奴",
        ingredients: [
            { name: "サバ", amount: "2切れ", category: "魚" },
            { name: "豆腐", amount: "1丁", category: "豆腐" },
            { name: "味噌", amount: "適量", category: "調味料" }
        ],
        recipe_query: "サバの味噌煮 レシピ"
    },
    {
        day: "水曜",
        main: "肉じゃが",
        side: "わかめの味噌汁",
        ingredients: [
            { name: "牛薄切り肉", amount: "200g", category: "肉" },
            { name: "じゃがいも", amount: "3個", category: "野菜" },
            { name: "人参", amount: "1本", category: "野菜" },
            { name: "玉ねぎ", amount: "1個", category: "野菜" },
            { name: "わかめ", amount: "適量", category: "乾物" }
        ],
        recipe_query: "肉じゃが レシピ"
    }
];

export const MOCK_ALTERNATIVES = [
    {
        main: "豚キムチ炒め",
        side: "もやしナムル",
        ingredients: [
            { name: "豚バラ肉", amount: "200g", category: "肉" },
            { name: "キムチ", amount: "150g", category: "漬物" },
            { name: "もやし", amount: "1袋", category: "野菜" }
        ],
        recipe_query: "豚キムチ炒め レシピ"
    },
    {
        main: "ハンバーグ",
        side: "コーンスープ",
        ingredients: [
            { name: "合い挽き肉", amount: "300g", category: "肉" },
            { name: "玉ねぎ", amount: "1個", category: "野菜" },
            { name: "パン粉", amount: "適量", category: "その他" }
        ],
        recipe_query: "ハンバーグ レシピ"
    }
];
