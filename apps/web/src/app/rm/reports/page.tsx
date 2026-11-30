'use client';

import React, { useState, useEffect } from 'react';
import {
  FileText,
  Printer,
  Calendar,
  Search,
  RefreshCw,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Layers,
  Users,
  Briefcase,
  ArrowDownLeft,
  ArrowUpRight,
  Receipt,
  Scale,
  CalendarDays,
  Lock,
} from 'lucide-react';

const REPORT_TABS = [
  { id: 'daily_collection', label: '১. দৈনিক RM সংগ্রহ', icon: ArrowDownLeft },
  { id: 'daily_sale', label: '২. দৈনিক RM বিক্রি', icon: ArrowUpRight },
  { id: 'customer_summary', label: '৩. গ্রাহকের হিসাব ও বাকি', icon: Users },
  { id: 'buyer_summary', label: '৪. ক্রেতার হিসাব ও বাকি', icon: Briefcase },
  { id: 'stock_summary', label: '৫. RM মজুত ও স্টক মুভমেন্ট', icon: Layers },
  { id: 'payments_out', label: '৬. টাকা দেওয়া রিপোর্ট', icon: TrendingDown },
  { id: 'receipts_in', label: '৭. টাকা পাওয়া রিপোর্ট', icon: TrendingUp },
  { id: 'dues_summary', label: '৮. বাকি টাকা রিপোর্ট', icon: Scale },
  { id: 'profit_loss_daily', label: '৯. দৈনিক লাভ-ক্ষতি', icon: DollarSign },
  { id: 'profit_loss_monthly', label: '১০. মাসিক লাভ-ক্ষতি', icon: CalendarDays },
  { id: 'expenses', label: '১১. খরচের রিপোর্ট', icon: Receipt },
  { id: 'daily_closing', label: '১২. দৈনিক বন্ধ হিসাব', icon: Lock },
];

export default function RmReportsPage() {
  const [activeTab, setActiveTab] = useState('daily_collection');
  const [loading, setLoading] = useState(true);
  const [reportData, setReportData] = useState<any>(null);

  // Filters
  const today = new Date().toISOString().slice(0, 10);
  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
    .toISOString()
    .slice(0, 10);
  const [startDate, setStartDate] = useState(monthStart);
  const [endDate, setEndDate] = useState(today);
  const [search, setSearch] = useState('');

  const fetchReport = async () => {
    try {
      setLoading(true);
      const res = await fetch(
        `/api/v1/rm/reports?type=${activeTab}&startDate=${startDate}&endDate=${endDate}&search=${encodeURIComponent(
          search
        )}`
      );
      const data = await res.json();
      if (data.success) {
        setReportData(data.data);
      }
    } catch (err) {
      console.error('Failed to fetch report:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, [activeTab, startDate, endDate]);

  const handlePrint = () => {
    window.print();
  };

  const handleDatePreset = (preset: 'today' | 'yesterday' | 'month' | 'all') => {
    const now = new Date();
    if (preset === 'today') {
      const d = now.toISOString().slice(0, 10);
      setStartDate(d);
      setEndDate(d);
    } else if (preset === 'yesterday') {
      const y = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
      setStartDate(y);
      setEndDate(y);
    } else if (preset === 'month') {
      setStartDate(monthStart);
      setEndDate(today);
    } else if (preset === 'all') {
      setStartDate('2024-01-01');
      setEndDate(today);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* Print-Only Header */}
      <div className="hidden print:block text-center border-b pb-4 mb-6">
        <h1 className="text-2xl font-bold text-slate-900">DAWAT ERP — মানি এক্সচেঞ্জ ও রিমিট্যান্স</h1>
        <p className="text-sm text-slate-600">মালয়েশিয়ান রিঙ্গিত (RM) কালেকশন ও ট্রেডিং ম্যানেজমেন্ট সিস্টেম</p>
        <p className="text-xs text-slate-500 mt-1">
          রিপোর্টের ধরন: <strong>{REPORT_TABS.find((t) => t.id === activeTab)?.label}</strong> | সময়কাল:{' '}
          {startDate} থেকে {endDate}
        </p>
      </div>

      {/* Page Header (Screen Only) */}
      <div className="print:hidden flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border/60 pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="h-10 w-10 rounded-xl bg-blue-600/10 text-blue-600 flex items-center justify-center font-bold text-xl">
              <FileText className="h-6 w-6 text-blue-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                সহজ ব্যবসায়িক রিপোর্ট (Business Reports)
              </h1>
              <p className="text-sm text-muted-foreground mt-0.5">
                দৈনিক ও মাসিক সংগ্রহ, বিক্রয়, মজুত, বাকি টাকা এবং লাভ-ক্ষতির সম্পূর্ণ বিবরণ
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:text-slate-900 font-medium text-sm transition shadow-sm"
          >
            <Printer className="h-4 w-4" />
            প্রিন্ট / PDF রিপোর্ট
          </button>
          <button
            onClick={fetchReport}
            disabled={loading}
            className="inline-flex items-center gap-2 px-3 py-2.5 rounded-xl border border-border bg-card hover:bg-muted/50 text-slate-700 dark:text-slate-200 text-sm font-medium transition"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            রিফ্রেশ
          </button>
        </div>
      </div>

      {/* Reports Selection Grid (Screen Only) */}
      <div className="print:hidden grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
        {REPORT_TABS.map((tab) => {
          const Icon = tab.icon;
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`p-3 rounded-xl border text-left text-xs font-semibold flex items-center gap-2.5 transition ${
                isSelected
                  ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                  : 'bg-card border-border/70 text-slate-700 dark:text-slate-300 hover:bg-muted/50'
              }`}
            >
              <Icon className={`h-4 w-4 shrink-0 ${isSelected ? 'text-white' : 'text-slate-500'}`} />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Filter Controls (Screen Only) */}
      <div className="print:hidden bg-card border border-border/80 rounded-2xl p-4 shadow-sm flex flex-wrap items-center justify-between gap-3 text-sm">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-semibold">
            <Calendar className="h-4 w-4 text-slate-500" />
            তারিখ:
          </div>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-border bg-background text-xs focus:ring-2 focus:ring-blue-500"
          />
          <span className="text-xs text-muted-foreground">থেকে</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-border bg-background text-xs focus:ring-2 focus:ring-blue-500"
          />

          <div className="flex items-center gap-1 ml-2">
            {[
              { id: 'today', label: 'আজ' },
              { id: 'yesterday', label: 'গতকাল' },
              { id: 'month', label: 'এই মাস' },
              { id: 'all', label: 'সব' },
            ].map((p) => (
              <button
                key={p.id}
                onClick={() => handleDatePreset(p.id as any)}
                className="px-2.5 py-1 text-xs rounded-md bg-muted/60 hover:bg-muted font-medium text-slate-700 dark:text-slate-300 transition"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <input
            type="text"
            placeholder="রিপোর্টে খুঁজুন..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="px-3.5 py-1.5 rounded-lg border border-border bg-background text-xs w-56 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Active Report Header / Summary Card */}
      {reportData?.summary && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {Object.entries(reportData.summary).map(([key, val]: [string, any], idx) => {
            let label = key;
            if (key === 'totalCount') label = 'মোট এন্ট্রি';
            else if (key === 'totalQuantityRM') label = 'মোট RM';
            else if (key === 'totalAmountBDT') label = 'মোট টাকা (BDT)';
            else if (key === 'totalPaidBDT') label = 'পরিশোধিত টাকা';
            else if (key === 'totalDueBDT') label = 'মোট বকেয়া (BDT)';
            else if (key === 'totalReceivedBDT') label = 'গৃহীত টাকা';
            else if (key === 'totalProfitBDT') label = 'মোট লাভ (BDT)';
            else if (key === 'totalSalesBDT') label = 'মোট বিক্রয়মূল্য';
            else if (key === 'totalCOGSBDT') label = 'ক্রয়মূল্য (COGS)';
            else if (key === 'totalGrossProfitBDT') label = 'মোট গ্রস লাভ';
            else if (key === 'totalExpensesBDT') label = 'মোট খরচ';
            else if (key === 'netProfitBDT') label = 'নিট লাভ (Net Profit)';
            else if (key === 'currentStockRM') label = 'বর্তমান মজুত RM';
            else if (key === 'currentValuationBDT') label = 'স্টক মূল্যায়ন BDT';

            return (
              <div key={idx} className="p-4 rounded-xl bg-card border border-border/80 shadow-sm">
                <span className="text-xs uppercase font-semibold text-muted-foreground">{label}</span>
                <div className="mt-2 text-xl font-bold text-slate-900 dark:text-white">
                  {typeof val === 'number' || !isNaN(Number(val))
                    ? Number(val).toLocaleString()
                    : String(val)}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Dynamic Report Content Based on Type */}
      <div className="bg-card border border-border/80 rounded-2xl p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b pb-3 border-border/60">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            {reportData?.title || REPORT_TABS.find((t) => t.id === activeTab)?.label}
          </h2>
          <span className="text-xs text-muted-foreground">
            সময়কাল: {startDate} থেকে {endDate}
          </span>
        </div>

        {/* 1. Daily Collection Report */}
        {activeTab === 'daily_collection' && (
          <div className="overflow-x-auto rounded-xl border border-border/60">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted/50 text-slate-700 dark:text-slate-300 font-semibold text-xs border-b">
                <tr>
                  <th className="py-2.5 px-3">তারিখ</th>
                  <th className="py-2.5 px-3">ভাউচার</th>
                  <th className="py-2.5 px-3">গ্রাহকের নাম</th>
                  <th className="py-2.5 px-3 text-right">RM পরিমাণ</th>
                  <th className="py-2.5 px-3 text-right">দর (রেট)</th>
                  <th className="py-2.5 px-3 text-right">মোট টাকা</th>
                  <th className="py-2.5 px-3 text-right">পরিশোধ</th>
                  <th className="py-2.5 px-3 text-right">বাকি</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {loading ? (
                  <tr>
                    <td colSpan={8} className="py-6 text-center text-muted-foreground">
                      লোড হচ্ছে...
                    </td>
                  </tr>
                ) : (reportData?.items || []).length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-6 text-center text-muted-foreground">
                      কোনো তথ্য পাওয়া যায়নি
                    </td>
                  </tr>
                ) : (
                  (reportData?.items || []).map((item: any) => (
                    <tr key={item._id} className="hover:bg-muted/30">
                      <td className="py-2.5 px-3 text-xs text-muted-foreground">
                        {new Date(item.date).toLocaleDateString('bn-BD')}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-xs">{item.voucherNo}</td>
                      <td className="py-2.5 px-3 font-semibold">{item.customerName}</td>
                      <td className="py-2.5 px-3 text-right font-bold text-emerald-600">
                        {Number(item.rmAmount).toLocaleString()} RM
                      </td>
                      <td className="py-2.5 px-3 text-right">৳ {item.rate}</td>
                      <td className="py-2.5 px-3 text-right font-semibold">
                        ৳ {Number(item.totalBDT).toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 text-right text-slate-700 dark:text-slate-300">
                        ৳ {Number(item.paidBDT).toLocaleString()}
                      </td>
                      <td
                        className={`py-2.5 px-3 text-right font-bold ${
                          parseFloat(item.dueBDT) > 0 ? 'text-rose-600' : 'text-slate-400'
                        }`}
                      >
                        ৳ {Number(item.dueBDT).toLocaleString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* 2. Daily Sale Report */}
        {activeTab === 'daily_sale' && (
          <div className="overflow-x-auto rounded-xl border border-border/60">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted/50 text-slate-700 dark:text-slate-300 font-semibold text-xs border-b">
                <tr>
                  <th className="py-2.5 px-3">তারিখ</th>
                  <th className="py-2.5 px-3">ভাউচার</th>
                  <th className="py-2.5 px-3">ক্রেতার নাম</th>
                  <th className="py-2.5 px-3 text-right">RM পরিমাণ</th>
                  <th className="py-2.5 px-3 text-right">বিক্রয় দর</th>
                  <th className="py-2.5 px-3 text-right">মোট বিক্রয়মূল্য</th>
                  <th className="py-2.5 px-3 text-right">আদায়</th>
                  <th className="py-2.5 px-3 text-right">বাকি</th>
                  <th className="py-2.5 px-3 text-right">লাভ (Profit)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {loading ? (
                  <tr>
                    <td colSpan={9} className="py-6 text-center text-muted-foreground">
                      লোড হচ্ছে...
                    </td>
                  </tr>
                ) : (reportData?.items || []).length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-6 text-center text-muted-foreground">
                      কোনো তথ্য পাওয়া যায়নি
                    </td>
                  </tr>
                ) : (
                  (reportData?.items || []).map((item: any) => (
                    <tr key={item._id} className="hover:bg-muted/30">
                      <td className="py-2.5 px-3 text-xs text-muted-foreground">
                        {new Date(item.date).toLocaleDateString('bn-BD')}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-xs">{item.voucherNo}</td>
                      <td className="py-2.5 px-3 font-semibold">{item.buyerName}</td>
                      <td className="py-2.5 px-3 text-right font-bold text-blue-600">
                        {Number(item.rmAmount).toLocaleString()} RM
                      </td>
                      <td className="py-2.5 px-3 text-right">৳ {item.sellingRate}</td>
                      <td className="py-2.5 px-3 text-right font-semibold">
                        ৳ {Number(item.totalBDT).toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 text-right text-slate-700 dark:text-slate-300">
                        ৳ {Number(item.receivedBDT).toLocaleString()}
                      </td>
                      <td
                        className={`py-2.5 px-3 text-right font-bold ${
                          parseFloat(item.dueBDT) > 0 ? 'text-amber-600' : 'text-slate-400'
                        }`}
                      >
                        ৳ {Number(item.dueBDT).toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 text-right font-bold text-emerald-600">
                        +৳ {Number(item.profitBDT).toLocaleString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* 3. Customer Summary Report */}
        {activeTab === 'customer_summary' && (
          <div className="overflow-x-auto rounded-xl border border-border/60">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted/50 text-slate-700 dark:text-slate-300 font-semibold text-xs border-b">
                <tr>
                  <th className="py-2.5 px-3">গ্রাহকের নাম</th>
                  <th className="py-2.5 px-3">মোবাইল নম্বর</th>
                  <th className="py-2.5 px-3 text-right">মোট দেওয়া RM</th>
                  <th className="py-2.5 px-3 text-right">মোট পাওনা BDT</th>
                  <th className="py-2.5 px-3 text-right">মোট পরিশোধ</th>
                  <th className="py-2.5 px-3 text-right">বর্তমান বাকি (Due)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-muted-foreground">
                      লোড হচ্ছে...
                    </td>
                  </tr>
                ) : (
                  (reportData?.items || []).map((c: any) => (
                    <tr key={c._id} className="hover:bg-muted/30">
                      <td className="py-2.5 px-3 font-semibold">{c.name}</td>
                      <td className="py-2.5 px-3 text-xs text-muted-foreground">{c.phone}</td>
                      <td className="py-2.5 px-3 text-right font-semibold">
                        {Number(c.totalRM).toLocaleString()} RM
                      </td>
                      <td className="py-2.5 px-3 text-right">৳ {Number(c.totalPayableBDT).toLocaleString()}</td>
                      <td className="py-2.5 px-3 text-right">৳ {Number(c.totalPaidBDT).toLocaleString()}</td>
                      <td
                        className={`py-2.5 px-3 text-right font-bold ${
                          parseFloat(c.currentDueBDT) > 0 ? 'text-rose-600' : 'text-emerald-600'
                        }`}
                      >
                        ৳ {Number(c.currentDueBDT).toLocaleString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* 4. Buyer Summary Report */}
        {activeTab === 'buyer_summary' && (
          <div className="overflow-x-auto rounded-xl border border-border/60">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted/50 text-slate-700 dark:text-slate-300 font-semibold text-xs border-b">
                <tr>
                  <th className="py-2.5 px-3">ক্রেতার নাম</th>
                  <th className="py-2.5 px-3">মোবাইল নম্বর</th>
                  <th className="py-2.5 px-3 text-right">মোট কেনা RM</th>
                  <th className="py-2.5 px-3 text-right">মোট বিক্রয় BDT</th>
                  <th className="py-2.5 px-3 text-right">মোট আদায় BDT</th>
                  <th className="py-2.5 px-3 text-right">বর্তমান পাওনা (Receivable)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-muted-foreground">
                      লোড হচ্ছে...
                    </td>
                  </tr>
                ) : (
                  (reportData?.items || []).map((b: any) => (
                    <tr key={b._id} className="hover:bg-muted/30">
                      <td className="py-2.5 px-3 font-semibold">{b.name}</td>
                      <td className="py-2.5 px-3 text-xs text-muted-foreground">{b.phone}</td>
                      <td className="py-2.5 px-3 text-right font-semibold">
                        {Number(b.totalRM).toLocaleString()} RM
                      </td>
                      <td className="py-2.5 px-3 text-right">৳ {Number(b.totalSalesBDT).toLocaleString()}</td>
                      <td className="py-2.5 px-3 text-right">৳ {Number(b.totalReceivedBDT).toLocaleString()}</td>
                      <td
                        className={`py-2.5 px-3 text-right font-bold ${
                          parseFloat(b.currentReceivableBDT) > 0 ? 'text-blue-600' : 'text-emerald-600'
                        }`}
                      >
                        ৳ {Number(b.currentReceivableBDT).toLocaleString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* 8. Dues Summary Report */}
        {activeTab === 'dues_summary' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-3">
              <h3 className="font-bold text-sm text-rose-600 flex items-center justify-between">
                <span>গ্রাহকদের পাওনা বকেয়া (Customer Payables)</span>
                <span>মোট: ৳ {Number(reportData?.customerPayableTotal || 0).toLocaleString()}</span>
              </h3>
              <div className="overflow-x-auto rounded-xl border border-border/60">
                <table className="w-full text-xs">
                  <thead className="bg-muted/50 border-b">
                    <tr>
                      <th className="py-2 px-3 text-left">গ্রাহক</th>
                      <th className="py-2 px-3 text-right">বাকি টাকা</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {(reportData?.customersWithDue || []).map((c: any) => (
                      <tr key={c._id}>
                        <td className="py-2 px-3 font-semibold">{c.name}</td>
                        <td className="py-2 px-3 text-right font-bold text-rose-600">
                          ৳ {Number(c.currentDueBDT).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="font-bold text-sm text-blue-600 flex items-center justify-between">
                <span>ক্রেতাদের কাছে পাওনা (Buyer Receivables)</span>
                <span>মোট: ৳ {Number(reportData?.buyerReceivableTotal || 0).toLocaleString()}</span>
              </h3>
              <div className="overflow-x-auto rounded-xl border border-border/60">
                <table className="w-full text-xs">
                  <thead className="bg-muted/50 border-b">
                    <tr>
                      <th className="py-2 px-3 text-left">ক্রেতা</th>
                      <th className="py-2 px-3 text-right">পাওনা টাকা</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {(reportData?.buyersWithDue || []).map((b: any) => (
                      <tr key={b._id}>
                        <td className="py-2 px-3 font-semibold">{b.name}</td>
                        <td className="py-2 px-3 text-right font-bold text-blue-600">
                          ৳ {Number(b.currentReceivableBDT).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Generic Table Fallback for other reports */}
        {['stock_summary', 'payments_out', 'receipts_in', 'expenses', 'daily_closing'].includes(
          activeTab
        ) && (
          <div className="overflow-x-auto rounded-xl border border-border/60">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted/50 text-slate-700 dark:text-slate-300 font-semibold text-xs border-b">
                <tr>
                  <th className="py-2.5 px-3">তারিখ / সময়</th>
                  <th className="py-2.5 px-3">বিবরণ / খাত</th>
                  <th className="py-2.5 px-3 text-right">পরিমাণ / টাকা</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {(reportData?.items || []).map((item: any, idx: number) => (
                  <tr key={idx} className="hover:bg-muted/30">
                    <td className="py-2.5 px-3 text-xs text-muted-foreground">
                      {new Date(item.date || item.createdAt).toLocaleDateString('bn-BD')}
                    </td>
                    <td className="py-2.5 px-3 font-semibold">
                      {item.type || item.category || item.notes || item.description || '-'}
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold text-slate-900 dark:text-white">
                      ৳ {Number(item.amountBDT || item.inflow || item.outflow || 0).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Print Signature Section */}
      <div className="hidden print:flex justify-between pt-16 text-xs text-slate-700">
        <div className="border-t border-slate-400 pt-1 w-44 text-center">
          হিসাবরক্ষক স্বাক্ষর
        </div>
        <div className="border-t border-slate-400 pt-1 w-44 text-center">
          ম্যানেজার / সত্ত্বাধিকারী স্বাক্ষর
        </div>
      </div>
    </div>
  );
}
