'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  CalendarCheck,
  Printer,
  Calendar,
  ArrowDownLeft,
  ArrowUpRight,
  Boxes,
  Wallet,
  TrendingUp,
  CreditCard,
  RefreshCw,
  Users,
  Briefcase,
} from 'lucide-react';
import { ApiClient } from '@/lib/api-client';
import { useI18n } from '@/lib/i18n';

export default function RmTodaySummaryPage() {
  const { formatNumber } = useI18n();
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchTodayData = async (dateStr?: string) => {
    try {
      setLoading(true);
      const query = dateStr ? `?date=${dateStr}` : `?date=${selectedDate}`;
      const res = await ApiClient.request(`/rm/today${query}`);
      if (res.success && res.data) {
        setData(res.data);
      }
    } catch (err) {
      console.error('Error fetching today summary:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTodayData(selectedDate);
  }, [selectedDate]);

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-12">
      {/* Header & Date Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs print:hidden">
        <div>
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
              <CalendarCheck className="w-5 h-5" />
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              আজকের হিসাব (Today's Complete Business Summary)
            </h1>
          </div>
          <p className="text-xs text-slate-500 font-medium mt-1">
            এক নজরে সারাদিনের RM সংগ্রহ, বিক্রি, নগদ টাকার প্রবাহ, লাভ ও খরচের সম্পূর্ণ হিসাব।
          </p>
        </div>

        <div className="flex items-center space-x-2">
          {/* Date Picker */}
          <div className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl border border-slate-300 bg-white">
            <Calendar className="w-4 h-4 text-slate-500" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="text-xs font-bold text-slate-800 outline-none cursor-pointer"
            />
          </div>

          <button
            onClick={() => fetchTodayData()}
            className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50"
            title="রিফ্রেশ"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-blue-600' : ''}`} />
          </button>

          <button
            onClick={() => window.print()}
            className="flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-md shadow-slate-900/10 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>প্রিন্ট করুন</span>
          </button>
        </div>
      </div>

      {/* Printable Report Header */}
      <div className="hidden print:block text-center pb-4 border-b border-slate-300">
        <h1 className="text-2xl font-black text-slate-900">দাওয়াত মানি এক্সচেঞ্জ — দৈনিক ব্যবসায়িক হিসাব</h1>
        <p className="text-xs text-slate-600 font-mono mt-1">তারিখ: {selectedDate}</p>
      </div>

      {/* Top 5 Highlight Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
            আজ RM সংগ্রহ
          </span>
          <span className="text-xl sm:text-2xl font-black text-slate-900 font-mono mt-1 block">
            {formatNumber(parseFloat(data?.collections?.totalRm || '0').toLocaleString())} RM
          </span>
          <span className="text-[10px] text-slate-500 font-medium">
            মূল্য: ৳{formatNumber(parseFloat(data?.collections?.totalPayableBDT || '0').toLocaleString())}
          </span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
            আজ RM বিক্রি
          </span>
          <span className="text-xl sm:text-2xl font-black text-slate-900 font-mono mt-1 block">
            {formatNumber(parseFloat(data?.sales?.totalRm || '0').toLocaleString())} RM
          </span>
          <span className="text-[10px] text-slate-500 font-medium">
            বিক্রি: ৳{formatNumber(parseFloat(data?.sales?.totalSalesValueBDT || '0').toLocaleString())}
          </span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-rose-200 bg-rose-50/20 shadow-xs">
          <span className="text-[11px] font-bold text-rose-600 uppercase tracking-wider block">
            আজকের বাকি (গ্রাহক)
          </span>
          <span className="text-xl sm:text-2xl font-black text-rose-600 font-mono mt-1 block">
            ৳{formatNumber(parseFloat(data?.collections?.totalDueBDT || '0').toLocaleString())}
          </span>
          <span className="text-[10px] text-slate-500 font-medium">গ্রাহকের পাওনা</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-emerald-200 bg-emerald-50/20 shadow-xs">
          <span className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider block">
            আজকের পাওনা (ক্রেতা)
          </span>
          <span className="text-xl sm:text-2xl font-black text-emerald-700 font-mono mt-1 block">
            ৳{formatNumber(parseFloat(data?.sales?.totalDueBDT || '0').toLocaleString())}
          </span>
          <span className="text-[10px] text-slate-500 font-medium">ক্রেতার নিকট বাকি</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-emerald-300 bg-emerald-50/40 shadow-xs col-span-2 sm:col-span-1">
          <span className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider block">
            আজকের নিট লাভ
          </span>
          <span className="text-xl sm:text-2xl font-black text-emerald-700 font-mono mt-1 block">
            +৳{formatNumber(parseFloat(data?.profit?.netProfitBDT || '0').toLocaleString())}
          </span>
          <span className="text-[10px] text-emerald-800 font-medium">
            মোট লাভ - খরচ
          </span>
        </div>
      </div>

      {/* Two Columns: Inventory & Cash Summaries */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* RM Inventory Movement */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
          <div className="flex items-center space-x-2 pb-2 border-b border-slate-100">
            <Boxes className="w-4 h-4 text-blue-600" />
            <h3 className="font-extrabold text-sm text-slate-900">আজকের RM মজুত প্রবাহ (RM Movement)</h3>
          </div>

          <div className="space-y-2 text-xs font-mono">
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-500">শুরুর RM মজুত (Opening):</span>
              <span className="font-bold text-slate-900">
                {formatNumber(parseFloat(data?.inventory?.openingStock || '0').toLocaleString())} RM
              </span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100 text-emerald-700">
              <span>+ আজ সংগৃহীত RM (Collection):</span>
              <span className="font-bold">
                +{formatNumber(parseFloat(data?.inventory?.collectedStock || '0').toLocaleString())} RM
              </span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100 text-blue-700">
              <span>- আজ বিক্রিত RM (Sales):</span>
              <span className="font-bold">
                -{formatNumber(parseFloat(data?.inventory?.soldStock || '0').toLocaleString())} RM
              </span>
            </div>
            <div className="flex justify-between pt-2 font-bold text-sm text-indigo-700">
              <span>= বর্তমানে হাতে RM মজুত:</span>
              <span>{formatNumber(parseFloat(data?.inventory?.currentStock || '0').toLocaleString())} RM</span>
            </div>
          </div>
        </div>

        {/* Financial Cash Flow */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
          <div className="flex items-center space-x-2 pb-2 border-b border-slate-100">
            <Wallet className="w-4 h-4 text-emerald-600" />
            <h3 className="font-extrabold text-sm text-slate-900">আজকের নগদ টাকার হিসাব (Cash Flow BDT)</h3>
          </div>

          <div className="space-y-2 text-xs font-mono">
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-500">শুরুর নগদ টাকা (Opening Cash):</span>
              <span className="font-bold text-slate-900">
                ৳{formatNumber(parseFloat(data?.cash?.openingCash || '0').toLocaleString())}
              </span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100 text-emerald-700">
              <span>+ ক্রেতাদের থেকে প্রাপ্ত টাকা:</span>
              <span className="font-bold">
                +৳{formatNumber(parseFloat(data?.cash?.receivedFromBuyersBDT || '0').toLocaleString())}
              </span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100 text-rose-700">
              <span>- গ্রাহকদের পরিশোধিত টাকা:</span>
              <span className="font-bold">
                -৳{formatNumber(parseFloat(data?.cash?.paidToCustomersBDT || '0').toLocaleString())}
              </span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100 text-slate-600">
              <span>- আজকের খরচ:</span>
              <span className="font-bold">
                -৳{formatNumber(parseFloat(data?.cash?.expensesBDT || '0').toLocaleString())}
              </span>
            </div>
            <div className="flex justify-between pt-2 font-bold text-sm text-slate-900">
              <span>= ক্লোজিং ক্যাশ ব্যালেন্স:</span>
              <span className="text-blue-700">
                ৳{formatNumber(parseFloat(data?.cash?.closingCash || '0').toLocaleString())} BDT
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Itemized Customer Collections Table */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
        <div className="flex items-center justify-between pb-2 border-b border-slate-100">
          <div className="flex items-center space-x-2">
            <Users className="w-4 h-4 text-emerald-600" />
            <h3 className="font-extrabold text-sm text-slate-900">আজকের গ্রাহকভিত্তিক সংগ্রহ (Customer Collections)</h3>
          </div>
          <span className="text-xs font-mono text-slate-400">
            মোট গ্রাহক: {data?.collections?.customerCount || 0} জন
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-500 text-[10px] uppercase font-bold">
                <th className="py-2.5 px-3">গ্রাহকের নাম</th>
                <th className="py-2.5 px-3">মোবাইল</th>
                <th className="py-2.5 px-3 text-right">RM পরিমাণ</th>
                <th className="py-2.5 px-3 text-right">মোট টাকা</th>
                <th className="py-2.5 px-3 text-right">আজ দেওয়া হয়েছে</th>
                <th className="py-2.5 px-3 text-right">আজকের বাকি</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data?.collections?.customerSummary && data.collections.customerSummary.length > 0 ? (
                data.collections.customerSummary.map((cg: any, idx: number) => (
                  <tr key={idx} className="hover:bg-slate-50/80">
                    <td className="py-2.5 px-3 font-bold text-slate-900">{cg.name}</td>
                    <td className="py-2.5 px-3 text-slate-500">{cg.phone || '-'}</td>
                    <td className="py-2.5 px-3 text-right font-bold text-emerald-700">
                      {formatNumber(parseFloat(cg.rmAmount).toLocaleString())} RM
                    </td>
                    <td className="py-2.5 px-3 text-right text-slate-900">
                      ৳{formatNumber(parseFloat(cg.payableBDT).toLocaleString())}
                    </td>
                    <td className="py-2.5 px-3 text-right text-slate-700">
                      ৳{formatNumber(parseFloat(cg.paidBDT).toLocaleString())}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      {parseFloat(cg.dueBDT) > 0 ? (
                        <span className="font-bold text-rose-600">
                          ৳{formatNumber(parseFloat(cg.dueBDT).toLocaleString())}
                        </span>
                      ) : (
                        <span className="text-emerald-600 text-[10px] font-semibold">০</span>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="py-4 text-center text-slate-400">
                    এই তারিখে কোনো সংগ্রহ হয়নি
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Itemized Buyer Sales Table */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
        <div className="flex items-center justify-between pb-2 border-b border-slate-100">
          <div className="flex items-center space-x-2">
            <Briefcase className="w-4 h-4 text-blue-600" />
            <h3 className="font-extrabold text-sm text-slate-900">আজকের ক্রেতাভিত্তিক বিক্রি (Buyer Sales)</h3>
          </div>
          <span className="text-xs font-mono text-slate-400">
            মোট ক্রেতা: {data?.sales?.buyerCount || 0} জন
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-500 text-[10px] uppercase font-bold">
                <th className="py-2.5 px-3">ক্রেতার নাম</th>
                <th className="py-2.5 px-3">মোবাইল</th>
                <th className="py-2.5 px-3 text-right">বিক্রিত RM</th>
                <th className="py-2.5 px-3 text-right">বিক্রয়মূল্য</th>
                <th className="py-2.5 px-3 text-right">আজ দিয়েছেন</th>
                <th className="py-2.5 px-3 text-right">আজকের বাকি</th>
                <th className="py-2.5 px-3 text-right">ব্যবসায়িক লাভ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data?.sales?.buyerSummary && data.sales.buyerSummary.length > 0 ? (
                data.sales.buyerSummary.map((bg: any, idx: number) => (
                  <tr key={idx} className="hover:bg-slate-50/80">
                    <td className="py-2.5 px-3 font-bold text-slate-900">{bg.name}</td>
                    <td className="py-2.5 px-3 text-slate-500">{bg.phone || '-'}</td>
                    <td className="py-2.5 px-3 text-right font-bold text-blue-700">
                      {formatNumber(parseFloat(bg.rmAmount).toLocaleString())} RM
                    </td>
                    <td className="py-2.5 px-3 text-right text-slate-900">
                      ৳{formatNumber(parseFloat(bg.salesValueBDT).toLocaleString())}
                    </td>
                    <td className="py-2.5 px-3 text-right text-slate-700">
                      ৳{formatNumber(parseFloat(bg.receivedBDT).toLocaleString())}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      {parseFloat(bg.dueBDT) > 0 ? (
                        <span className="font-bold text-rose-600">
                          ৳{formatNumber(parseFloat(bg.dueBDT).toLocaleString())}
                        </span>
                      ) : (
                        <span className="text-slate-400">০</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold text-emerald-600">
                      +৳{formatNumber(parseFloat(bg.profitBDT).toLocaleString())}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="py-4 text-center text-slate-400">
                    এই তারিখে কোনো বিক্রি হয়নি
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
