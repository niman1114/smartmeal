'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { saveStorageData, getStorageData } from '@/lib/storage';

export default function Home() {
  const router = useRouter();
  const [recentDishes, setRecentDishes] = useState('');
  const [ngIngredients, setNgIngredients] = useState('');
  const [maxTime, setMaxTime] = useState('30');
  const [familySize, setFamilySize] = useState('2');

  useEffect(() => {
    const data = getStorageData();
    if (data.user_settings) {
      setRecentDishes(data.user_settings.recent_dishes.join('、'));
      setNgIngredients(data.user_settings.ng_ingredients.join('、'));
      setMaxTime(data.user_settings.max_time || '30');
      setFamilySize(data.user_settings.family_size || '2');
    }
  }, []);

  const handleSave = () => {
    if (!recentDishes.trim()) {
      alert('最近作った料理を入力してください');
      return;
    }

    const validDishes = recentDishes.split(/、|\n/).map(s => s.trim()).filter(Boolean);
    const ngList = ngIngredients.split(/、|\n/).map(s => s.trim()).filter(Boolean);

    saveStorageData({
      user_settings: {
        recent_dishes: validDishes,
        ng_ingredients: ngList,
        max_time: parseInt(maxTime),
        family_size: parseInt(familySize),
        api_key: '' // Cleared as it's now server-side
      }
    });

    router.push('/plan');
  };

  return (
    <main className="container animate-fade-in" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', padding: '2rem' }}>
      <div className="glass-card" style={{ width: '100%', maxWidth: '500px' }}>
        <h1 style={{ fontSize: '2rem', fontWeight: 'bold', textAlign: 'center', marginBottom: '2rem', background: 'linear-gradient(135deg, hsl(var(--primary)), hsl(var(--secondary)))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
          スマートミール
        </h1>

        <div style={{ marginBottom: '1.5rem' }}>
          <label className="label">最近作った料理 (3つ以上)</label>
          <textarea
            className="input"
            rows={3}
            placeholder="例: カレー、豚汁、ハンバーグ"
            value={recentDishes}
            onChange={(e) => setRecentDishes(e.target.value)}
          />
        </div>

        <div style={{ marginBottom: '1.5rem' }}>
          <label className="label">苦手な食材 (あれば)</label>
          <input
            className="input"
            placeholder="例: パクチー、レバー"
            value={ngIngredients}
            onChange={(e) => setNgIngredients(e.target.value)}
          />
        </div>

        <div style={{ marginBottom: '2rem' }}>
          <label className="label">調理時間の上限 (分)</label>
          <input
            type="number"
            className="input"
            value={maxTime}
            onChange={(e) => setMaxTime(e.target.value)}
          />
        </div>

        <div style={{ marginBottom: '2rem' }}>
          <label className="label">家族の人数 (人)</label>
          <input
            type="number"
            className="input"
            value={familySize}
            onChange={(e) => setFamilySize(e.target.value)}
            min="1"
          />
        </div>

        <button onClick={handleSave} className="btn btn-primary" style={{ width: '100%' }}>
          献立を作成する
        </button>
      </div>
    </main>
  );
}
