'use client';

import React, { useState, useEffect } from 'react';
import {
  Layers,
  ArrowDownLeft,
  ArrowUpRight,
  RefreshCw,
  PlusCircle,
  MinusCircle,
  SlidersHorizontal,
  History,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  Calendar,
  X,
  FileText,
} from 'lucide-react';

interface Movement {
  _id: string;
  movementNo: string;
  movementType: string;
  openingQuantity: string;
  inflowQuantity: string;
  outflowQuantity: string;
  closingQuantity: string;
  unitCostRate: string;
  reference: string;
  notes: string;
  createdAt: string;
}

interface StockData {
  currentRmStock: string;
  openingRmStock: string;
  todayRmCollected: string;
  todayRmSold: string;
  todayAdjustmentsIn: string;
  todayAdjustmentsOut: string;
  wacRate: string;
  stockValuationBDT: string;
  movements: Movement[];
}

export default function RmStockPage() {
  const [loading, setLoading] = useState(true);
  const [stockData, setStockData] = useState<StockData | null>(null);
  const [filterType, setFilterType] = useState('ALL');
  const [search, setSearch] = useState('');

  // Adjustment Modal
  const [showAdjustModal, setShowAdjustModal] = useState(false);
  const [adjustType, setAdjustType] = useState<'IN' | 'OUT'>('IN');
  const [adjustQty, setAdjustQty] = useState('');
  const [adjustReason, setAdjustReason] = useState('ফিজিক্যাল গুনে পার্থক্য');
  const [adjustRate, setAdjustRate] = useState('');
  const [adjustNotes, setAdjustNotes] = useState('');
  const [adjustLoading, setAdjustLoading] = useState(false);
  const [adjustError, setAdjustError] = useState('');
  const [adjustSuccess, setAdjustSuccess] = useState('');

  const fetchStock = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/v1/rm/stock');
      const data = await res.json();
      if (data.success) {
        setStockData(data.data);
      }
    } catch (err) {
      console.error('Failed to fetch stock:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStock();
  }, []);

  const handleAdjustSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdjustError('');
    setAdjustSuccess('');

    if (!adjustQty || parseFloat(adjustQty) <= 0) {
      setAdjustError('সমন্বয় পরিমাণ ০ এর বেশি হতে হবে');
      return;
    }
    if (!adjustReason) {
      setAdjustError('সমন্বয়ের কারণ নির্বাচন বা উল্লেখ করুন');
      return;
    }

    try {
      setAdjustLoading(true);
      const res = await fetch('/api/v1/rm/stock/adjust', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          quantity: adjustQty,
          type: adjustType,
          reason: adjustReason,
          rate: adjustRate || stockData?.wacRate,
          notes: adjustNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'সমন্বয় ব্যর্থ হয়েছে');
      }

      setAdjustSuccess(data.message || 'সফলভাবে সমন্বয় করা হয়েছে');
      setAdjustQty('');
      setAdjustNotes('');
      setTimeout(() => {
        setShowAdjustModal(false);
        setAdjustSuccess('');
        fetchStock();
      }, 1200);
    } catch (err: any) {
      setAdjustError(err.message || 'ত্রুটি ঘটেছে');
    } finally {
      setAdjustLoading(false);
    }
  };

  const filteredMovements = (stockData?.movements || []).filter((m) => {
    if (filterType !== 'ALL') {
      if (filterType === 'COLLECTION' && m.movementType !== 'PURCHASE') return false;
      if (filterType === 'SALE' && m.movementType !== 'SALE') return false;
      if (filterType === 'ADJUSTMENT' && m.movementType !== 'INVENTORY_ADJUSTMENT') return false;
      if (filterType === 'REVERSAL' && m.movementType !== 'REVERSAL') return false;
    }
    if (search) {
      const q = search.toLowerCase();
      const matchRef = m.reference?.toLowerCase().includes(q);
      const matchNo = m.movementNo?.toLowerCase().includes(q);
      const matchNotes = m.notes?.toLowerCase().includes(q);
      if (!matchRef && !matchNo && !matchNotes) return false;
    }
    return true;
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border/60 pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="h-10 w-10 rounded-xl bg-blue-600/10 text-blue-600 flex items-center justify-center font-bold text-xl">
              <Layers className="h-6 w-6 text-blue-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                RM মজুত ও স্টক রেজিস্টার (RM Stock Management)
              </h1>
              <p className="text-sm text-muted-foreground mt-0.5">
                মালয়েশিয়ান রিঙ্গিত (RM) লাইভ মজুত, দৈনিক ব্যালেন্স ও সমন্বয়
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => {
              setAdjustRate(stockData?.wacRate || '30.00');
              setShowAdjustModal(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 text-white font-medium text-sm hover:bg-blue-700 transition shadow-sm"
          >
            <SlidersHorizontal className="h-4 w-4" />
            মজুত সমন্বয় (Adjust Stock)
          </button>
          <button
            onClick={fetchStock}
            disabled={loading}
            className="inline-flex items-center gap-2 px-3 py-2.5 rounded-xl border border-border bg-card hover:bg-muted/50 text-slate-700 dark:text-slate-200 text-sm font-medium transition"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            রিফ্রেশ
          </button>
        </div>
      </div>

      {/* Main Stock Highlight Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Live Stock */}
        <div className="p-5 rounded-2xl bg-gradient-to-br from-blue-600 to-blue-700 text-white shadow-md relative overflow-hidden">
          <div className="flex justify-between items-start">
            <span className="text-xs uppercase tracking-wider font-semibold text-blue-100">
              বর্তমানে হাতে থাকা RM
            </span>
            <span className="p-1.5 rounded-lg bg-white/20">
              <Layers className="h-4 w-4 text-white" />
            </span>
          </div>
          <div className="mt-3 text-3xl font-extrabold tracking-tight">
            {loading ? '...' : `${Number(stockData?.currentRmStock || 0).toLocaleString()} RM`}
          </div>
          <div className="mt-2 text-xs text-blue-100 flex items-center justify-between">
            <span>গড় মূল্য: ৳ {stockData?.wacRate || '0.00'}</span>
            <span className="font-medium bg-white/20 px-2 py-0.5 rounded text-[11px]">লাইভ স্টক</span>
          </div>
        </div>

        {/* Card 2: Opening RM */}
        <div className="p-5 rounded-2xl bg-card border border-border/80 shadow-sm">
          <div className="flex justify-between items-start text-muted-foreground">
            <span className="text-xs uppercase tracking-wider font-semibold">দিনের শুরুতে মজুত (Opening)</span>
            <Calendar className="h-4 w-4 text-slate-400" />
          </div>
          <div className="mt-3 text-2xl font-bold text-slate-900 dark:text-white">
            {loading ? '...' : `${Number(stockData?.openingRmStock || 0).toLocaleString()} RM`}
          </div>
          <div className="mt-2 text-xs text-slate-500">দিনের শুরুর অবিক্রীত RM</div>
        </div>

        {/* Card 3: Today Collection vs Sales */}
        <div className="p-5 rounded-2xl bg-card border border-border/80 shadow-sm">
          <div className="flex justify-between items-start text-muted-foreground">
            <span className="text-xs uppercase tracking-wider font-semibold">আজ সংগ্রহ ও বিক্রি</span>
            <TrendingUp className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="mt-2.5 space-y-1">
            <div className="flex justify-between items-center text-sm font-semibold">
              <span className="text-emerald-600 flex items-center gap-1">
                <ArrowDownLeft className="h-3.5 w-3.5" /> আজ সংগ্রহ:
              </span>
              <span>{loading ? '...' : `+${Number(stockData?.todayRmCollected || 0).toLocaleString()} RM`}</span>
            </div>
            <div className="flex justify-between items-center text-sm font-semibold">
              <span className="text-blue-600 flex items-center gap-1">
                <ArrowUpRight className="h-3.5 w-3.5" /> আজ বিক্রি:
              </span>
              <span>{loading ? '...' : `-${Number(stockData?.todayRmSold || 0).toLocaleString()} RM`}</span>
            </div>
          </div>
        </div>

        {/* Card 4: Total Valuation */}
        <div className="p-5 rounded-2xl bg-card border border-border/80 shadow-sm">
          <div className="flex justify-between items-start text-muted-foreground">
            <span className="text-xs uppercase tracking-wider font-semibold">স্টকের আনুমানিক মূল্য (BDT)</span>
            <span className="text-xs font-bold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded">
              BDT মূল্য
            </span>
          </div>
          <div className="mt-3 text-2xl font-bold text-slate-900 dark:text-white">
            {loading ? '...' : `৳ ${Number(stockData?.stockValuationBDT || 0).toLocaleString()}`}
          </div>
          <div className="mt-2 text-xs text-slate-500">গড় ক্রয়মূল্যে মোট টাকার হিসাব</div>
        </div>
      </div>

      {/* Stock Equation Card */}
      <div className="p-5 rounded-2xl bg-blue-50/60 dark:bg-blue-950/20 border border-blue-200/60 dark:border-blue-900/40">
        <div className="flex items-center gap-2 font-bold text-sm text-blue-900 dark:text-blue-200 mb-2">
          <CheckCircle2 className="h-4 w-4 text-blue-600" />
          স্বয়ংক্রিয় স্টক ব্যালেন্স হিসাব সূত্র (Automatic RM Balance Formula)
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm md:text-base font-medium text-slate-800 dark:text-slate-200">
          <span className="bg-white dark:bg-slate-900 px-3 py-1.5 rounded-lg border border-border shadow-xs">
            শুরুর RM: <strong className="text-slate-900 dark:text-white">{Number(stockData?.openingRmStock || 0).toLocaleString()}</strong>
          </span>
          <span className="text-slate-400 font-bold">+</span>
          <span className="bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-200 px-3 py-1.5 rounded-lg border border-emerald-200 shadow-xs">
            আজ সংগ্রহ: <strong>+{Number(stockData?.todayRmCollected || 0).toLocaleString()}</strong>
          </span>
          <span className="text-slate-400 font-bold">-</span>
          <span className="bg-blue-50 dark:bg-blue-950/50 text-blue-800 dark:text-blue-200 px-3 py-1.5 rounded-lg border border-blue-200 shadow-xs">
            আজ বিক্রি: <strong>-{Number(stockData?.todayRmSold || 0).toLocaleString()}</strong>
          </span>
          <span className="text-slate-400 font-bold">=</span>
          <span className="bg-blue-600 text-white px-3.5 py-1.5 rounded-lg font-bold shadow-sm">
            বর্তমান মজুত: {Number(stockData?.currentRmStock || 0).toLocaleString()} RM
          </span>
        </div>
      </div>

      {/* Stock Movement Register Table */}
      <div className="bg-card border border-border/80 rounded-2xl p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-2">
            <History className="h-5 w-5 text-slate-500" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              RM স্টক খতিয়ান ও মুভমেন্ট রেজিস্টার (Stock Movements)
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              placeholder="ভাউচার বা বিবরণ খুঁজুন..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-border bg-background text-sm w-48 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <div className="flex items-center rounded-lg border border-border p-0.5 bg-muted/40 text-xs font-medium">
              {[
                { id: 'ALL', label: 'সব মুভমেন্ট' },
                { id: 'COLLECTION', label: 'সংগ্রহ' },
                { id: 'SALE', label: 'বিক্রি' },
                { id: 'ADJUSTMENT', label: 'সমন্বয়' },
                { id: 'REVERSAL', label: 'বাতিল' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setFilterType(tab.id)}
                  className={`px-2.5 py-1 rounded-md transition ${
                    filterType === tab.id
                      ? 'bg-white dark:bg-slate-800 shadow-xs text-blue-600 dark:text-blue-400 font-bold'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto rounded-xl border border-border/60">
          <table className="w-full text-left text-sm">
            <thead className="bg-muted/50 text-slate-700 dark:text-slate-300 font-semibold text-xs border-b border-border/80 uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4">তারিখ ও সময়</th>
                <th className="py-3 px-4">ভাউচার/রেফারেন্স</th>
                <th className="py-3 px-4">মুভমেন্ট ধরন</th>
                <th className="py-3 px-4 text-right">RM জমা (+)</th>
                <th className="py-3 px-4 text-right">RM বের (-)</th>
                <th className="py-3 px-4 text-right">অবশিষ্ট মজুত</th>
                <th className="py-3 px-4 text-right">ইউনিট দর</th>
                <th className="py-3 px-4">বিবরণ / নোট</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-muted-foreground">
                    তথ্য লোড হচ্ছে...
                  </td>
                </tr>
              ) : filteredMovements.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-muted-foreground">
                    কোন স্টক মুভমেন্ট রেকর্ড পাওয়া যায়নি
                  </td>
                </tr>
              ) : (
                filteredMovements.map((m) => {
                  const isIn = parseFloat(m.inflowQuantity) > 0;
                  const isOut = parseFloat(m.outflowQuantity) > 0;
                  return (
                    <tr key={m._id} className="hover:bg-muted/30 transition">
                      <td className="py-3 px-4 text-xs text-muted-foreground whitespace-nowrap">
                        {new Date(m.createdAt).toLocaleString('bn-BD', {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs font-semibold text-slate-800 dark:text-slate-200">
                        {m.reference}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-medium ${
                            m.movementType === 'PURCHASE'
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                              : m.movementType === 'SALE'
                              ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300'
                              : m.movementType === 'INVENTORY_ADJUSTMENT'
                              ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300'
                              : 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
                          }`}
                        >
                          {m.movementType === 'PURCHASE'
                            ? 'RM সংগ্রহ'
                            : m.movementType === 'SALE'
                            ? 'RM বিক্রয়'
                            : m.movementType === 'INVENTORY_ADJUSTMENT'
                            ? 'মজুত সমন্বয়'
                            : 'বাতিল/রিভার্সাল'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-semibold text-emerald-600">
                        {isIn ? `+${Number(m.inflowQuantity).toLocaleString()} RM` : '-'}
                      </td>
                      <td className="py-3 px-4 text-right font-semibold text-rose-600">
                        {isOut ? `-${Number(m.outflowQuantity).toLocaleString()} RM` : '-'}
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-slate-900 dark:text-white">
                        {Number(m.closingQuantity).toLocaleString()} RM
                      </td>
                      <td className="py-3 px-4 text-right text-xs text-muted-foreground">
                        ৳ {Number(m.unitCostRate).toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-400 max-w-xs truncate">
                        {m.notes || '-'}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Quick Stock Adjustment Modal */}
      {showAdjustModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-2xl w-full max-w-md shadow-2xl p-6 relative animate-in fade-in zoom-in-95">
            <button
              onClick={() => setShowAdjustModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-1 rounded-lg"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2.5 mb-4">
              <div className="h-9 w-9 rounded-xl bg-blue-100 dark:bg-blue-900/50 text-blue-600 flex items-center justify-center">
                <SlidersHorizontal className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-bold text-lg text-slate-900 dark:text-white">
                  মজুত সমন্বয় (Adjust RM Stock)
                </h3>
                <p className="text-xs text-muted-foreground">
                  বর্তমান হাতে থাকা মজুত: <strong>{stockData?.currentRmStock} RM</strong>
                </p>
              </div>
            </div>

            {adjustError && (
              <div className="p-3 mb-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{adjustError}</span>
              </div>
            )}
            {adjustSuccess && (
              <div className="p-3 mb-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 text-emerald-700 dark:text-emerald-300 text-xs flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{adjustSuccess}</span>
              </div>
            )}

            <form onSubmit={handleAdjustSubmit} className="space-y-4 text-sm">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  সমন্বয়ের ধরন
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setAdjustType('IN')}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                      adjustType === 'IN'
                        ? 'bg-emerald-500 text-white border-emerald-600'
                        : 'border-border bg-muted/40 text-muted-foreground'
                    }`}
                  >
                    <PlusCircle className="h-4 w-4" /> মজুত বৃদ্ধি (+)
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdjustType('OUT')}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                      adjustType === 'OUT'
                        ? 'bg-rose-500 text-white border-rose-600'
                        : 'border-border bg-muted/40 text-muted-foreground'
                    }`}
                  >
                    <MinusCircle className="h-4 w-4" /> মজুত হ্রাস (-)
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  সমন্বয়ের পরিমাণ (RM) *
                </label>
                <input
                  type="number"
                  step="any"
                  required
                  placeholder="যেমন: 500"
                  value={adjustQty}
                  onChange={(e) => setAdjustQty(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-blue-500 font-semibold"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  দর / মূল্যায়ন রেট (BDT)
                </label>
                <input
                  type="number"
                  step="any"
                  value={adjustRate}
                  onChange={(e) => setAdjustRate(e.target.value)}
                  placeholder="রেট (ডিফল্ট গড় ক্রয়মূল্য)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  সমন্বয়ের কারণ *
                </label>
                <select
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="ফিজিক্যাল গুনে পার্থক্য">ফিজিক্যাল গুনে পার্থক্য</option>
                  <option value="ভাউচার ছাড়া প্রারম্ভিক স্টক">ভাউচার ছাড়া প্রারম্ভিক স্টক</option>
                  <option value="ক্যাশিয়ার ব্যালেন্স সমন্বয়">ক্যাশিয়ার ব্যালেন্স সমন্বয়</option>
                  <option value="অন্যান্য হিসাব সংশোধন">অন্যান্য হিসাব সংশোধন</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  মন্তব্য বা নোট (ঐচ্ছিক)
                </label>
                <input
                  type="text"
                  placeholder="বিস্তারিত বিবরণ..."
                  value={adjustNotes}
                  onChange={(e) => setAdjustNotes(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-blue-500 text-xs"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAdjustModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-border text-xs font-semibold hover:bg-muted transition"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={adjustLoading}
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-sm transition disabled:opacity-50"
                >
                  {adjustLoading ? 'সংরক্ষণ হচ্ছে...' : 'সমন্বয় সংরক্ষণ করুন'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
