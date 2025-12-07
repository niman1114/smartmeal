'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getStorageData } from '@/lib/storage';

export default function ShoppingListPage() {
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [list, setList] = useState({});
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        const data = getStorageData();
        const plan = data.history.last_plan;

        if (!plan || plan.length === 0) {
            router.push('/plan');
            return;
        }

        // Aggregate ingredients
        const aggregated = {};

        plan.forEach(day => {
            (day.ingredients || []).forEach(ing => {
                if (!aggregated[ing.category]) {
                    aggregated[ing.category] = [];
                }
                // Simple aggregation: just add to list. 
                // Advanced: merge same items (e.g. "Onion 1" + "Onion 2" = "Onion 3").
                // MVP: Just list them, maybe with simple name matching.

                const existing = aggregated[ing.category].find(i => i.name === ing.name);
                if (existing) {
                    // Very basic string concatenation for MVP
                    existing.amount = `${existing.amount} + ${ing.amount}`;
                } else {
                    aggregated[ing.category].push({ ...ing });
                }
            });
        });

        setList(aggregated);
        setLoading(false);
    }, [router]);

    const handleCopy = () => {
        let text = "【買い出しリスト】\n";
        Object.entries(list).forEach(([category, items]) => {
            text += `\n■ ${category}\n`;
            items.forEach(item => {
                text += `- ${item.name} ${item.amount}\n`;
            });
        });

        navigator.clipboard.writeText(text).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        });
    };

    if (loading) return <div className="container">Loading...</div>;

    return (
        <main className="container animate-fade-in" style={{ padding: '2rem 1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                <h1 style={{ fontSize: '1.5rem', margin: 0 }}>買い出しリスト</h1>
                <button onClick={() => router.push('/plan')} className="btn btn-secondary" style={{ padding: '0.5rem 1rem', fontSize: '0.8rem' }}>
                    ← 献立へ戻る
                </button>
            </div>

            <div className="glass-card" style={{ marginBottom: '2rem' }}>
                {Object.entries(list).length === 0 ? (
                    <p>リストはありません。</p>
                ) : (
                    Object.entries(list).map(([category, items], i) => (
                        <div key={category} style={{ marginBottom: '1.5rem' }}>
                            <h3 style={{
                                fontSize: '1.1rem',
                                borderBottom: '2px solid hsl(var(--secondary))',
                                paddingBottom: '0.25rem',
                                marginBottom: '0.75rem',
                                color: 'hsl(var(--primary))'
                            }}>
                                {category}
                            </h3>
                            <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                                {items.map((item, j) => (
                                    <li key={j} style={{
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        padding: '0.5rem 0',
                                        borderBottom: '1px dashed hsl(var(--border))'
                                    }}>
                                        <span>{item.name}</span>
                                        <span style={{ color: 'hsl(var(--muted-foreground))' }}>{item.amount}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))
                )}
            </div>

            <button
                onClick={handleCopy}
                className={`btn ${copied ? 'btn-secondary' : 'btn-primary'}`}
                style={{ width: '100%', position: 'sticky', bottom: '1rem', boxShadow: '0 4px 20px rgba(0,0,0,0.2)' }}
            >
                {copied ? 'コピーしました！' : 'リストをコピー'}
            </button>
        </main>
    );
}
