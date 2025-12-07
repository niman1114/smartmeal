'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getStorageData, saveStorageData } from '@/lib/storage';
import { normalizeDishes, generateMealPlan, getAlternativeDish, getDishIngredients } from '@/lib/ai-service';

export default function PlanPage() {
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [plan, setPlan] = useState([]);
    const [recommendations, setRecommendations] = useState([]);
    const [days, setDays] = useState(3);
    const [generating, setGenerating] = useState(false);

    // Modal State
    const [editingIndex, setEditingIndex] = useState(null);
    const [editMain, setEditMain] = useState('');
    const [editSide, setEditSide] = useState('');
    const [editIngredients, setEditIngredients] = useState([]);
    const [alternatives, setAlternatives] = useState([]);
    const [loadingAlts, setLoadingAlts] = useState(false);
    const [saving, setSaving] = useState(false); // New state for saving

    useEffect(() => {
        const data = getStorageData();
        if (!data.user_settings.recent_dishes.length) {
            router.push('/');
            return;
        }
        setLoading(false);
    }, [router]);

    const handleGenerate = async () => {
        setGenerating(true);
        const data = getStorageData();

        try {
            const normalized = await normalizeDishes(
                data.user_settings.recent_dishes,
                data.user_settings.api_key
            );

            const result = await generateMealPlan(
                normalized,
                data.user_settings.ng_ingredients,
                days,
                data.user_settings.api_key
            );

            const newPlan = Array.isArray(result) ? result : result.plan;
            const newRecs = result.recommendations || [];

            setPlan(newPlan);
            setRecommendations(newRecs);

            saveStorageData({
                ...data,
                history: {
                    ...data.history,
                    last_plan: newPlan,
                    last_recommendations: newRecs
                }
            });
        } catch (error) {
            console.error("Generation failed", error);
            alert("献立の生成に失敗しました。");
        } finally {
            setGenerating(false);
        }
    };

    const openEditModal = (index) => {
        setEditingIndex(index);
        setEditMain(plan[index].main);
        setEditSide(plan[index].side);
        setEditIngredients(plan[index].ingredients || []);
        setAlternatives([]);
    };

    const closeEditModal = () => {
        setEditingIndex(null);
        setAlternatives([]);
        setSaving(false);
    };

    const handleSaveEdit = async () => {
        setSaving(true);
        const data = getStorageData();
        let finalIngredients = editIngredients;

        // If the main dish name changed and we don't have matching ingredients (or it was manual input)
        // We should try to fetch ingredients for it.
        // Simple check: if the name is different from the original plan AND different from the currently set ingredients' source (if we tracked it).
        // For now, if it's manual input, we might want to refresh ingredients.
        // But if the user selected an alternative, `editIngredients` is already updated.
        // So we only need to fetch if `editIngredients` is empty or if the user manually typed something new.

        // Heuristic: If the current `editMain` is NOT in the alternatives list AND not the original, fetch ingredients.
        // Or simpler: Just always fetch if it's a manual change.
        // Let's assume if the user typed, they want ingredients.

        // We can use normalizeDishes to get ingredients for a single dish string.
        if (editMain !== plan[editingIndex].main) {
            // Check if it matches an alternative we just selected
            const selectedAlt = alternatives.find(a => a.main === editMain);
            const selectedRec = recommendations.find(r => r.main === editMain);

            if (!selectedAlt && !selectedRec) {
                // It's likely a manual input
                try {
                    const ingredients = await getDishIngredients(editMain, data.user_settings.api_key);
                    if (ingredients && ingredients.length > 0) {
                        finalIngredients = ingredients;
                    }
                } catch (e) {
                    console.error("Failed to fetch ingredients for manual input", e);
                    // Fallback: keep old ingredients or empty? Maybe keep old is safer to avoid empty list, or empty.
                    // Let's keep old but maybe warn? No, just keep old or empty.
                }
            }
        }

        const newPlan = [...plan];
        newPlan[editingIndex] = {
            ...newPlan[editingIndex],
            main: editMain,
            side: editSide,
            ingredients: finalIngredients || [], // Ensure it's an array
            recipe_query: `${editMain} レシピ`
        };
        setPlan(newPlan);

        saveStorageData({
            ...data,
            history: { ...data.history, last_plan: newPlan }
        });

        closeEditModal();
    };

    const handleGetAlternatives = async () => {
        setLoadingAlts(true);
        const data = getStorageData();
        try {
            const alt1 = await getAlternativeDish(plan[editingIndex], data.user_settings.api_key);
            setAlternatives([alt1]);
        } catch (e) {
            alert("候補の取得に失敗しました");
        } finally {
            setLoadingAlts(false);
        }
    };

    const handleSelectAndSave = (alt) => {
        const newPlan = [...plan];
        newPlan[editingIndex] = {
            ...newPlan[editingIndex],
            main: alt.main,
            side: alt.side,
            ingredients: alt.ingredients || [],
            recipe_query: `${alt.main} レシピ`
        };
        setPlan(newPlan);

        const data = getStorageData();
        saveStorageData({
            ...data,
            history: { ...data.history, last_plan: newPlan }
        });

        closeEditModal();
    };

    const handleToShoppingList = () => {
        router.push('/shopping-list');
    };

    if (loading) return <div className="container">読み込み中...</div>;

    return (
        <main className="container animate-fade-in" style={{ padding: '2rem 1rem', paddingBottom: '6rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                <h1 style={{ fontSize: '1.5rem', margin: 0 }}>献立プラン</h1>
                <button onClick={() => router.push('/')} className="btn btn-secondary" style={{ padding: '0.5rem 1rem', fontSize: '0.8rem' }}>
                    設定へ戻る
                </button>
            </div>

            {plan.length === 0 ? (
                <div className="glass-card" style={{ textAlign: 'center', padding: '3rem 1rem' }}>
                    <p style={{ marginBottom: '1.5rem' }}>何日分の献立を作りますか？</p>
                    <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center', marginBottom: '2rem' }}>
                        {[3, 5, 7].map(d => (
                            <button
                                key={d}
                                onClick={() => setDays(d)}
                                className={`btn ${days === d ? 'btn-primary' : 'btn-secondary'}`}
                            >
                                {d}日分
                            </button>
                        ))}
                    </div>
                    <button
                        onClick={handleGenerate}
                        className="btn btn-primary"
                        disabled={generating}
                        style={{ minWidth: '200px' }}
                    >
                        {generating ? 'AIが思考中...' : '献立を生成する'}
                    </button>
                </div>
            ) : (
                <>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '3rem' }}>
                        {plan.map((day, i) => (
                            <div key={i} className="glass-card" style={{ animationDelay: `${i * 0.1}s`, padding: '1.5rem', position: 'relative' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                                    <span style={{
                                        backgroundColor: 'hsl(var(--secondary))',
                                        padding: '0.25rem 0.75rem',
                                        borderRadius: '1rem',
                                        fontSize: '0.9rem',
                                        fontWeight: 'bold'
                                    }}>
                                        {day.day}
                                    </span>
                                    <button
                                        onClick={() => openEditModal(i)}
                                        className="btn btn-secondary"
                                        style={{
                                            padding: '0.25rem 0.75rem',
                                            fontSize: '0.8rem',
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '0.25rem'
                                        }}
                                    >
                                        ✏️ 変更
                                    </button>
                                </div>

                                <div style={{ marginBottom: '1.5rem' }}>
                                    <h3 style={{ fontSize: '1.4rem', marginBottom: '0.5rem', color: 'hsl(var(--foreground))' }}>{day.main}</h3>
                                    <p style={{ color: 'hsl(var(--muted-foreground))', fontSize: '1rem' }}>
                                        副菜: {day.side}
                                    </p>
                                </div>

                                <div style={{ display: 'flex', gap: '0.5rem' }}>
                                    <a
                                        href={`https://cookpad.com/search/${encodeURIComponent(day.recipe_query)}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="btn btn-secondary"
                                        style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem', flex: 1, justifyContent: 'center' }}
                                    >
                                        クックパッド
                                    </a>
                                    <a
                                        href={`https://www.kurashiru.com/search?query=${encodeURIComponent(day.recipe_query)}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="btn btn-secondary"
                                        style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem', flex: 1, justifyContent: 'center' }}
                                    >
                                        クラシル
                                    </a>
                                </div>
                            </div>
                        ))}
                    </div>

                    <div style={{ position: 'sticky', bottom: '1rem', padding: '0 1rem' }}>
                        <button
                            onClick={handleToShoppingList}
                            className="btn btn-primary"
                            style={{ width: '100%', boxShadow: '0 4px 20px rgba(0,0,0,0.2)' }}
                        >
                            買い出しリストを見る
                        </button>
                    </div>
                </>
            )}

            {editingIndex !== null && (
                <div style={{
                    position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
                    backgroundColor: 'rgba(0,0,0,0.5)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    zIndex: 1000
                }}>
                    <div className="glass-card" style={{ width: '90%', maxWidth: '400px', maxHeight: '80vh', display: 'flex', flexDirection: 'column', backgroundColor: 'hsl(var(--background))' }}>
                        <h2 style={{ fontSize: '1.2rem', marginBottom: '1rem', flexShrink: 0 }}>献立の変更</h2>

                        <div style={{ overflowY: 'auto', flexGrow: 1, paddingRight: '0.5rem' }}>
                            <div style={{ marginBottom: '1rem' }}>
                                <label className="label">メイン</label>
                                <input
                                    className="input"
                                    value={editMain}
                                    onChange={(e) => setEditMain(e.target.value)}
                                />
                            </div>
                            <div style={{ marginBottom: '1.5rem' }}>
                                <label className="label">副菜</label>
                                <input
                                    className="input"
                                    value={editSide}
                                    onChange={(e) => setEditSide(e.target.value)}
                                />
                            </div>

                            <div style={{ marginBottom: '1.5rem' }}>
                                <button
                                    onClick={handleSaveEdit}
                                    className="btn btn-primary"
                                    style={{ width: '100%' }}
                                    disabled={saving}
                                >
                                    {saving ? '更新中...' : '決定'}
                                </button>
                            </div>

                            <div style={{ marginBottom: '1.5rem' }}>
                                <button
                                    onClick={handleGetAlternatives}
                                    className="btn btn-secondary"
                                    style={{ width: '100%', marginBottom: '0.5rem' }}
                                    disabled={loadingAlts}
                                >
                                    {loadingAlts ? 'AIが考え中...' : '✨ AIに別の案を出してもらう'}
                                </button>

                                {alternatives.map((alt, i) => (
                                    <div
                                        key={i}
                                        onClick={() => handleSelectAndSave(alt)}
                                        style={{
                                            padding: '0.5rem',
                                            border: '1px solid hsl(var(--border))',
                                            borderRadius: '0.5rem',
                                            marginBottom: '0.5rem',
                                            cursor: 'pointer',
                                            backgroundColor: 'hsl(var(--secondary) / 0.5)'
                                        }}
                                    >
                                        <div style={{ fontWeight: 'bold' }}>{alt.main}</div>
                                        <div style={{ fontSize: '0.8rem' }}>{alt.side}</div>
                                    </div>
                                ))}

                                {/* Stock Selection */}
                                {recommendations.length > 0 && (
                                    <div style={{ marginTop: '1rem', borderTop: '1px dashed hsl(var(--border))', paddingTop: '1rem' }}>
                                        <p style={{ fontSize: '0.9rem', marginBottom: '0.5rem', color: 'hsl(var(--muted-foreground))' }}>
                                            その他の提案レシピ:
                                        </p>
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                            {recommendations.map((rec, i) => (
                                                <button
                                                    key={i}
                                                    onClick={() => handleSelectAndSave(rec)}
                                                    className="btn btn-secondary"
                                                    style={{
                                                        justifyContent: 'flex-start',
                                                        textAlign: 'left',
                                                        fontSize: '0.9rem',
                                                        padding: '0.5rem'
                                                    }}
                                                >
                                                    <span>{rec.main}</span>
                                                    <span style={{ fontSize: '0.8rem', color: 'hsl(var(--muted-foreground))', marginLeft: 'auto' }}>
                                                        {rec.side}
                                                    </span>
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>

                        <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem', flexShrink: 0 }}>
                            <button onClick={closeEditModal} className="btn btn-secondary" style={{ flex: 1 }}>
                                キャンセル
                            </button>
                        </div>
                    </div>
                </div>
            )}

        </main>
    );
}
