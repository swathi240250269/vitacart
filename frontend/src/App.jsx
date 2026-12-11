import { useEffect, useMemo, useState } from 'react';
import DancingProduce from './components/DancingProduce';
import GoldSparkles from './components/GoldSparkles';
import { DEFAULT_MONTHLY_IDS, GOALS, MICRO_FACTS, PRODUCE_DB, RAINBOW_COLORS } from './data/produce';

const API_BASE = 'http://localhost:5000/api';

export default function App() {
  const [activeTab, setActiveTab] = useState('explore');
  const [selectedGoal, setSelectedGoal] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [monthlyList, setMonthlyList] = useState(DEFAULT_MONTHLY_IDS);
  const [backendItems, setBackendItems] = useState([]);
  const [backendConnected, setBackendConnected] = useState(false);
  const [loggedToday, setLoggedToday] = useState(() => new Set());
  const [factIndex, setFactIndex] = useState(0);

  useEffect(() => {
    let cancelled = false;
    async function loadFromBackend() {
      try {
        const [healthRes, itemsRes] = await Promise.all([
          fetch(`${API_BASE}/health`),
          fetch(`${API_BASE}/items`),
        ]);
        if (!healthRes.ok || !itemsRes.ok) return;
        const items = await itemsRes.json();
        if (cancelled) return;
        setBackendConnected(true);
        setBackendItems(items);
        if (Array.isArray(items) && items.length > 0) {
          const matchedIds = items
            .map((row) =>
              PRODUCE_DB.find(
                (p) => p.name.toLowerCase() === String(row.title || '').toLowerCase()
              )?.id
            )
            .filter(Boolean);
          if (matchedIds.length > 0) {
            setMonthlyList((prev) => Array.from(new Set([...prev, ...matchedIds])));
          }
        }
      } catch {
        if (!cancelled) setBackendConnected(false);
      }
    }
    loadFromBackend();
    return () => {
      cancelled = true;
    };
  }, []);

  const activeItems = useMemo(
    () => PRODUCE_DB.filter((p) => monthlyList.includes(p.id)),
    [monthlyList]
  );

  const { score, colors } = useMemo(() => {
    if (activeItems.length === 0) return { score: 0, colors: new Set() };
    const colorSet = new Set(activeItems.map((i) => i.color));
    const hasQuick = activeItems.some((i) => i.shelfLifeDays <= 7);
    const hasLong = activeItems.some((i) => i.shelfLifeDays >= 20);
    const varietyPts = Math.min(40, (colorSet.size / 5) * 40);
    const countPts = Math.min(35, (activeItems.length / 7) * 35);
    const balancePts = (hasQuick ? 12.5 : 0) + (hasLong ? 12.5 : 0);
    return { score: Math.round(varietyPts + countPts + balancePts), colors: colorSet };
  }, [activeItems]);

  const filteredExplore = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return PRODUCE_DB.filter((item) => {
      const matchGoal = selectedGoal === 'All' || item.goals.includes(selectedGoal);
      const matchType = typeFilter === 'all' || item.type === typeFilter;
      const matchQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.importance.toLowerCase().includes(q) ||
        item.nutrients.some((n) => n.toLowerCase().includes(q));
      return matchGoal && matchType && matchQuery;
    });
  }, [selectedGoal, typeFilter, searchQuery]);

  const dailyMix = useMemo(() => {
    const vegs = activeItems.filter((p) => p.type === 'Vegetable').sort((a, b) => a.shelfLifeDays - b.shelfLifeDays);
    const fruits = activeItems.filter((p) => p.type === 'Fruit').sort((a, b) => a.shelfLifeDays - b.shelfLifeDays);
    const mix = [];
    const maxLen = Math.max(vegs.length, fruits.length);
    for (let i = 0; i < maxLen && mix.length < 6; i++) {
      if (vegs[i]) mix.push(vegs[i]);
      if (fruits[i] && mix.length < 6) mix.push(fruits[i]);
    }
    return mix;
  }, [activeItems]);

  const dailyTarget = Math.min(6, Math.max(1, dailyMix.length));
  const dailyDoneCount = Math.min(loggedToday.size, dailyTarget);
  const dailyPct = activeItems.length === 0 ? 0 : Math.round((dailyDoneCount / dailyTarget) * 100);
  const urgentSpoil = useMemo(
    () => [...activeItems].sort((a, b) => a.shelfLifeDays - b.shelfLifeDays)[0],
    [activeItems]
  );

  const gapSuggestions = useMemo(() => {
    const missing = PRODUCE_DB.filter((p) => !monthlyList.includes(p.id));
    return missing.sort((a, b) => (colors.has(a.color) ? 1 : 0) - (colors.has(b.color) ? 1 : 0)).slice(0, 3);
  }, [monthlyList, colors]);

  async function toggleItem(id) {
    const isRemoving = monthlyList.includes(id);
    setMonthlyList((prev) => {
      if (prev.includes(id)) {
        setLoggedToday((logged) => {
          const next = new Set(logged);
          next.delete(id);
          return next;
        });
        return prev.filter((x) => x !== id);
      }
      return [...prev, id];
    });

    if (!backendConnected) return;
    const item = PRODUCE_DB.find((p) => p.id === id);
    if (!item) return;

    try {
      if (isRemoving) {
        const match = backendItems.find(
          (row) => String(row.title || '').toLowerCase() === item.name.toLowerCase()
        );
        if (match) {
          await fetch(`${API_BASE}/items/${match.id}`, { method: 'DELETE' });
          setBackendItems((prev) => prev.filter((r) => r.id !== match.id));
        }
      } else {
        const res = await fetch(`${API_BASE}/items`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: item.name,
            category: item.type.toLowerCase(),
            effectiveness: item.effectiveness ?? 85,
          }),
        });
        if (res.ok) {
          const created = await res.json();
          setBackendItems((prev) => [created, ...prev]);
        }
      }
    } catch {
      // Keep optimistic UI state if backend request fails
    }
  }

  function toggleLogged(id) {
    setLoggedToday((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <>
      <GoldSparkles />

      <div className="relative z-10 max-w-5xl mx-auto px-4 py-6 space-y-6">
        {/* Top App Header */}
        <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-[var(--card-border)]">
          <div className="flex items-center gap-3 flex-wrap">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-pink-500 to-rose-600 text-white flex items-center justify-center text-lg font-bold shrink-0 shadow-md">
              VC
            </div>
            <div>
              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="text-2xl font-extrabold tracking-tight text-rose-950">VitaCart</h1>
                <DancingProduce />
              </div>
              <p className="text-sm text-[var(--muted-foreground)] mt-0.5">
                Shop with purpose. Nourish every day.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="px-3.5 py-2 rounded-xl bg-[var(--card)] border border-[var(--card-border)] shadow-sm text-sm flex items-center gap-2">
              <span className="text-[var(--muted-foreground)]">Monthly Score:</span>
              <span className="font-bold text-[var(--success)] tabular-nums">{score}%</span>
            </div>
            <div className="px-3.5 py-2 rounded-xl bg-[var(--card)] border border-[var(--card-border)] shadow-sm text-sm flex items-center gap-2">
              <span className="text-[var(--muted-foreground)]">Today&apos;s Intake:</span>
              <span className="font-bold text-[var(--primary)] tabular-nums">
                {dailyDoneCount} / {dailyTarget}
              </span>
            </div>
            <div className="px-3.5 py-2 rounded-xl bg-[var(--card)] border border-[var(--card-border)] shadow-sm text-sm flex items-center gap-1.5">
              <span>🔥</span>
              <span className="font-semibold tabular-nums">3-day streak</span>
            </div>
          </div>
        </header>

        {/* Primary Navigation Boxes */}
        <nav className="grid grid-cols-1 sm:grid-cols-3 gap-3" role="tablist">
          {[
            { id: 'explore', icon: '🥗', bg: 'bg-pink-100', title: 'Why It Matters', sub: 'Explore veggies & fruits' },
            { id: 'monthly', icon: '🛒', bg: 'bg-emerald-100', title: `Monthly List & Score (${monthlyList.length})`, sub: 'Rainbow & freshness plan' },
            { id: 'daily', icon: '🍽️', bg: 'bg-amber-100', title: "Today's Daily Intake", sub: 'Daily veggie & fruit mix' }
          ].map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`p-3.5 rounded-2xl text-left transition cursor-pointer flex items-center gap-3 ${
                  active
                    ? 'shadow-md bg-[var(--primary)] text-[var(--primary-foreground)] border-2 border-[var(--primary)]'
                    : 'shadow-sm bg-[var(--card)] border border-[var(--card-border)] text-[var(--foreground)] hover:border-[var(--primary)]'
                }`}
              >
                <div className={`w-11 h-11 rounded-xl ${tab.bg} text-2xl flex items-center justify-center shrink-0`}>
                  {tab.icon}
                </div>
                <div>
                  <div className="text-base font-bold">{tab.title}</div>
                  <div className="text-sm opacity-85">{tab.sub}</div>
                </div>
              </button>
            );
          })}
        </nav>

        {/* TAB 1: EXPLORE */}
        {activeTab === 'explore' && (
          <section className="space-y-4">
            <div className="bg-[var(--card)] border border-[var(--card-border)] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-sm font-bold text-[var(--accent)]">
                  <span>✨</span>
                  <span>Did You Know?</span>
                </div>
                <p className="text-sm text-[var(--foreground)] leading-relaxed">{MICRO_FACTS[factIndex]}</p>
              </div>
              <button
                onClick={() => setFactIndex((i) => (i + 1) % MICRO_FACTS.length)}
                className="self-start sm:self-center shrink-0 text-sm px-3.5 py-2 rounded-lg border border-[var(--card-border)] hover:bg-[var(--background)] transition cursor-pointer font-medium"
              >
                Next Fact →
              </button>
            </div>

            <div className="bg-[var(--card)] border border-[var(--card-border)] rounded-xl p-4 space-y-3 shadow-sm">
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search vegetable, fruit, or nutrient (e.g. Iron, Spinach, Gut)..."
                  className="flex-1 px-3.5 py-2.5 rounded-lg bg-[var(--background)] border border-[var(--card-border)] text-base text-[var(--foreground)] placeholder:text-[var(--placeholder)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                />
                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  className="px-3.5 py-2.5 rounded-lg bg-[var(--background)] border border-[var(--card-border)] text-sm text-[var(--foreground)]"
                >
                  <option value="all">All Produce</option>
                  <option value="Vegetable">Vegetables Only</option>
                  <option value="Fruit">Fruits Only</option>
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-medium text-[var(--muted-foreground)] mr-1">Body &amp; Mood Goal:</span>
                <div className="flex flex-wrap gap-2">
                  {GOALS.map((g) => (
                    <button
                      key={g}
                      onClick={() => setSelectedGoal(g)}
                      className={`px-3 py-1.5 rounded-full text-sm font-medium transition cursor-pointer ${
                        selectedGoal === g
                          ? 'bg-[var(--primary)] text-[var(--primary-foreground)]'
                          : 'bg-[var(--background)] border border-[var(--card-border)] text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredExplore.length === 0 ? (
                <div className="col-span-full text-center py-8 text-sm text-[var(--muted-foreground)] bg-[var(--card)] border border-[var(--card-border)] rounded-xl">
                  No produce matched your filter. Try clearing the search or selecting &quot;All&quot;.
                </div>
              ) : (
                filteredExplore.map((item) => {
                  const inList = monthlyList.includes(item.id);
                  return (
                    <article
                      key={item.id}
                      className="bg-[var(--card)] border border-[var(--card-border)] rounded-xl p-4 flex flex-col justify-between space-y-3 shadow-sm"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <span className="text-3xl">{item.emoji}</span>
                            <div>
                              <h3 className="text-base font-bold">{item.name}</h3>
                              <p className="text-sm text-[var(--muted-foreground)]">
                                {item.type} · {item.color} · Lasts ~{item.shelfLifeDays} days
                              </p>
                            </div>
                          </div>
                          <button
                            onClick={() => toggleItem(item.id)}
                            className={`px-3.5 py-2 rounded-lg text-sm font-semibold transition cursor-pointer shrink-0 ${
                              inList
                                ? 'bg-[var(--background)] border border-[var(--success)] text-[var(--success)]'
                                : 'bg-[var(--primary)] text-[var(--primary-foreground)]'
                            }`}
                          >
                            {inList ? '✓ In Monthly List' : '+ Add to List'}
                          </button>
                        </div>

                        <div className="p-3 rounded-lg bg-[var(--background)] border border-[var(--card-border)] text-sm leading-relaxed">
                          <span className="font-semibold">Why it matters:</span> {item.importance}
                        </div>

                        <div className="flex flex-wrap gap-1.5">
                          {item.nutrients.map((n) => (
                            <span
                              key={n}
                              className="text-sm px-2.5 py-0.5 rounded-md bg-[var(--background)] border border-[var(--card-border)]"
                            >
                              {n}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="pt-2.5 border-t border-[var(--card-border)] space-y-1.5 text-sm">
                        <div>
                          <span className="font-semibold text-[var(--accent)]">⚡ Power Pairing:</span>{' '}
                          <span className="text-[var(--muted-foreground)]">{item.synergy}</span>
                        </div>
                        <div>
                          <span className="font-semibold text-[var(--success)]">💰 Smart Swap:</span>{' '}
                          <span className="text-[var(--muted-foreground)]">{item.budgetSwap}</span>
                        </div>
                        <div className="text-[var(--muted-foreground)]">
                          🛒 Solo Monthly Qty: <span className="text-[var(--foreground)] font-medium">{item.monthlyQty}</span>
                        </div>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </section>
        )}

        {/* TAB 2: MONTHLY LIST */}
        {activeTab === 'monthly' && (
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-1 space-y-4">
              <div className="bg-[var(--card)] border border-[var(--card-border)] rounded-xl p-4 space-y-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold">Monthly Effectiveness</h2>
                  <span className="text-lg font-bold px-3 py-0.5 rounded-full bg-[var(--background)] border border-[var(--card-border)] tabular-nums">
                    {score}%
                  </span>
                </div>
                <div className="w-full h-3 rounded-full bg-[var(--background)] overflow-hidden border border-[var(--card-border)]">
                  <div className="bar-fill h-full bg-[var(--success)]" style={{ width: `${score}%` }} />
                </div>
                <p className="text-sm text-[var(--muted-foreground)]">
                  {score >= 80
                    ? 'Excellent! Your monthly basket covers diverse nutrients and balances fresh vs. long-lasting items.'
                    : score >= 50
                      ? 'Good start! Add 1–2 missing colors below to boost your Effectiveness Score.'
                      : 'Your list is light — add more produce variety for a balanced month.'}
                </p>

                <div className="pt-3 border-t border-[var(--card-border)] space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold">Eat-the-Rainbow Coverage</h3>
                    <span className="text-sm text-[var(--muted-foreground)]">{colors.size} / 5 colors</span>
                  </div>
                  <div className="space-y-2">
                    {RAINBOW_COLORS.map((c) => {
                      const hit = colors.has(c.key);
                      return (
                        <div key={c.key} className="space-y-1">
                          <div className="flex justify-between text-sm">
                            <span className={hit ? 'text-[var(--foreground)] font-medium' : 'text-[var(--muted-foreground)]'}>
                              {c.label}
                            </span>
                            <span>{hit ? '✓' : 'Missing'}</span>
                          </div>
                          <div className="w-full h-2 rounded-full bg-[var(--background)] overflow-hidden">
                            <div className={`bar-fill h-full ${c.barClass}`} style={{ width: hit ? '100%' : '0%' }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="bg-[var(--card)] border border-[var(--card-border)] rounded-xl p-4 space-y-3 shadow-sm">
                <div className="flex items-center gap-2">
                  <span>💡</span>
                  <h3 className="text-base font-bold">Gap Finder Suggestions</h3>
                </div>
                <p className="text-sm text-[var(--muted-foreground)]">
                  Missing nutrients or colors in your monthly plan? Add one of these:
                </p>
                <div className="space-y-2">
                  {gapSuggestions.length === 0 ? (
                    <div className="text-sm text-[var(--success)] font-medium">All catalog items are already in your plan!</div>
                  ) : (
                    gapSuggestions.map((p) => (
                      <div
                        key={p.id}
                        className="p-3 rounded-lg bg-[var(--background)] border border-[var(--card-border)] flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-semibold truncate">
                            {p.emoji} {p.name}{' '}
                            <span className="text-[var(--muted-foreground)] font-normal">({p.color})</span>
                          </div>
                          <div className="text-sm text-[var(--muted-foreground)] truncate">
                            Adds {p.nutrients[0]} &amp; {p.nutrients[1]}
                          </div>
                        </div>
                        <button
                          onClick={() => toggleItem(p.id)}
                          className="px-3 py-1.5 rounded-md bg-[var(--primary)] text-[var(--primary-foreground)] text-sm font-semibold shrink-0 cursor-pointer"
                        >
                          + Add
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            <div className="lg:col-span-2 bg-[var(--card)] border border-[var(--card-border)] rounded-xl p-4 space-y-4 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--card-border)]">
                <div>
                  <h2 className="text-base font-bold">Your Monthly Grocery Plan (Solo Portion)</h2>
                  <p className="text-sm text-[var(--muted-foreground)]">
                    Auto-grouped by shelf life so fresh items don&apos;t spoil before Week 3.
                  </p>
                </div>
                <button
                  onClick={() => setMonthlyList(DEFAULT_MONTHLY_IDS)}
                  className="text-sm px-3.5 py-2 rounded-lg border border-[var(--card-border)] hover:bg-[var(--background)] transition cursor-pointer font-medium"
                >
                  Reset Recommended List
                </button>
              </div>

              {activeItems.length === 0 ? (
                <div className="text-sm text-[var(--muted-foreground)] py-6 text-center">
                  Your monthly list is empty. Add vegetables and fruits from the Why It Matters tab or Gap Finder.
                </div>
              ) : (
                <div className="space-y-4">
                  {['Week 1–2 Fresh (Eat First)', 'Week 3–4 Restock', 'Monthly Long-Lasting Staples'].map((cad) => {
                    const group = activeItems.filter((i) => i.cadence === cad);
                    if (group.length === 0) return null;
                    return (
                      <div key={cad} className="space-y-2">
                        <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--muted-foreground)]">{cad}</h3>
                        <div className="space-y-2">
                          {group.map((i) => (
                            <div
                              key={i.id}
                              className="p-3 rounded-lg bg-[var(--background)] border border-[var(--card-border)] flex flex-wrap items-center justify-between gap-2"
                            >
                              <div className="flex items-center gap-2.5">
                                <span className="text-2xl">{i.emoji}</span>
                                <div>
                                  <div className="text-sm font-bold">
                                    {i.name}{' '}
                                    <span className="font-normal text-[var(--muted-foreground)]">· {i.monthlyQty}</span>
                                  </div>
                                  <div className="text-sm text-[var(--muted-foreground)]">{i.nutrients.join(' · ')}</div>
                                </div>
                              </div>
                              <button
                                onClick={() => toggleItem(i.id)}
                                className="text-sm px-3 py-1.5 rounded-md border border-[var(--card-border)] text-[var(--error)] hover:bg-[var(--card)] cursor-pointer font-medium"
                              >
                                Remove
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        )}

        {/* TAB 3: DAILY INTAKE */}
        {activeTab === 'daily' && (
          <section className="space-y-4">
            <div className="bg-[var(--card)] border border-[var(--card-border)] rounded-xl p-4 space-y-3 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold">Today&apos;s Produce Goal (Vegetables &amp; Fruits)</h2>
                  <p className="text-sm text-[var(--muted-foreground)]">
                    Balanced daily mix of vegetables and fruits from your active monthly grocery list
                  </p>
                </div>
                <span className="text-base font-bold text-[var(--primary)] tabular-nums">
                  {dailyDoneCount} / {dailyTarget} servings
                </span>
              </div>
              <div className="w-full h-3.5 rounded-full bg-[var(--background)] overflow-hidden border border-[var(--card-border)]">
                <div className="bar-fill h-full bg-[var(--primary)]" style={{ width: `${dailyPct}%` }} />
              </div>

              <div className="p-3.5 rounded-lg bg-[var(--background)] border border-[var(--warning)] flex items-start gap-2.5 text-sm">
                <span className="text-lg leading-none">⏳</span>
                <div>
                  <span className="font-semibold text-[var(--warning)]">Spoilage Rescue Priority:</span>{' '}
                  <span className="text-[var(--foreground)]">
                    {urgentSpoil
                      ? `Use ${urgentSpoil.emoji} ${urgentSpoil.name} first (~${urgentSpoil.shelfLifeDays}-day freshness). ${urgentSpoil.dailyIdea}`
                      : 'Add items to your monthly list to see freshness priorities.'}
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-[var(--card)] border border-[var(--card-border)] rounded-xl p-4 space-y-3 shadow-sm">
              <div className="flex items-center justify-between pb-2 border-b border-[var(--card-border)]">
                <h3 className="text-base font-bold">Suggested Daily Intake Plan (Veggies &amp; Fruits)</h3>
                <span className="text-sm text-[var(--muted-foreground)]">Tap &quot;Ate It&quot; to log &amp; build your streak</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {dailyMix.length === 0 ? (
                  <div className="col-span-full text-sm text-[var(--muted-foreground)] py-6 text-center">
                    No items in your monthly list yet.
                  </div>
                ) : (
                  dailyMix.map((item) => {
                    const done = loggedToday.has(item.id);
                    return (
                      <div
                        key={item.id}
                        className={`p-4 rounded-xl bg-[var(--background)] border ${
                          done ? 'border-[var(--success)]' : 'border-[var(--card-border)]'
                        } flex flex-col justify-between space-y-2.5`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <span className="text-2xl">{item.emoji}</span>
                            <div>
                              <div className="text-base font-bold">
                                {item.mealSlot}: {item.name}{' '}
                                <span className="text-sm font-normal text-[var(--muted-foreground)]">({item.type})</span>
                              </div>
                              <div className="text-sm text-[var(--muted-foreground)]">
                                {item.goals[0]} · {item.nutrients[0]}
                              </div>
                            </div>
                          </div>
                          <button
                            onClick={() => toggleLogged(item.id)}
                            className={`px-3.5 py-1.5 rounded-lg text-sm font-semibold cursor-pointer transition ${
                              done
                                ? 'bg-[var(--success)] text-[var(--primary-foreground)]'
                                : 'bg-[var(--card)] border border-[var(--card-border)] hover:border-[var(--primary)]'
                            }`}
                          >
                            {done ? '✓ Logged' : 'Ate It'}
                          </button>
                        </div>
                        <p className="text-sm text-[var(--muted-foreground)] leading-relaxed">{item.dailyIdea}</p>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </section>
        )}
      </div>
    </>
  );
}
