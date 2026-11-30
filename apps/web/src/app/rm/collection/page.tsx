'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ArrowDownLeft,
  Coins,
  CheckCircle2,
  AlertCircle,
  FileText,
  Boxes,
  Printer,
  History,
  RotateCcw,
  Plus,
} from 'lucide-react';
import { ApiClient } from '@/lib/api-client';
import { useI18n } from '@/lib/i18n';
import { DecimalMath } from '@erp/shared';

interface PartyOption {
  _id: string;
  partyNo: string;
  name: string;
  phone: string;
  currentBalanceBDT: string;
}

interface AccountOption {
  _id: string;
  accountNo: string;
  accountName: string;
  accountType: string;
  balanceBDT: string;
}

export default function RmCollectionPage() {
  const { formatNumber } = useI18n();

  // Parties & Accounts
  const [parties, setParties] = useState<PartyOption[]>([]);
  const [accounts, setAccounts] = useState<AccountOption[]>([]);
  const [selectedPartyId, setSelectedPartyId] = useState<string>('');
  const [customerName, setCustomerName] = useState<string>('');
  const [phone, setPhone] = useState<string>('');

  // Form Fields
  const [date, setDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [rmAmount, setRmAmount] = useState<string>('20000');
  const [rate, setRate] = useState<string>('30.50');
  const [paidAmount, setPaidAmount] = useState<string>('400000');
  const [paymentAccountId, setPaymentAccountId] = useState<string>('');
  const [notes, setNotes] = useState<string>('');

  // Execution State
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [successResult, setSuccessResult] = useState<any | null>(null);

  // Recent Collections List
  const [recentList, setRecentList] = useState<any[]>([]);

  const loadInitialData = async () => {
    try {
      // 1. Fetch Customers
      const pRes = await ApiClient.request('/currency/parties?type=CUSTOMER');
      if (pRes.success && Array.isArray(pRes.data)) {
        setParties(pRes.data);
        if (pRes.data.length > 0) {
          setSelectedPartyId(pRes.data[0]._id);
          setCustomerName(pRes.data[0].name);
          setPhone(pRes.data[0].phone || '');
        }
      }

      // 2. Fetch Accounts
      const aRes = await ApiClient.request('/currency/accounts');
      if (aRes.success && Array.isArray(aRes.data)) {
        setAccounts(aRes.data);
        if (aRes.data.length > 0) {
          setPaymentAccountId(aRes.data[0]._id);
        }
      }

      // 3. Fetch Recent Collections
      const cRes = await ApiClient.request('/currency/purchases?currency=MYR');
      if (cRes.success && Array.isArray(cRes.data)) {
        setRecentList(cRes.data);
      }
    } catch (err) {
      console.error('Error loading initial data:', err);
    }
  };

  useEffect(() => {
    loadInitialData();
  }, []);

  // Real-time Calculations
  const totalCostBDT = rmAmount && rate ? DecimalMath.multiply(rmAmount, rate).toFixed(2) : '0.00';
  const dueAmountBDT = totalCostBDT && paidAmount ? DecimalMath.subtract(totalCostBDT, paidAmount).toFixed(2) : '0.00';

  const handleRmChange = (val: string) => {
    setRmAmount(val);
    const newTotal = val && rate ? DecimalMath.multiply(val, rate).toFixed(2) : '0.00';
    setPaidAmount(newTotal);
  };

  const handleRateChange = (val: string) => {
    setRate(val);
    const newTotal = rmAmount && val ? DecimalMath.multiply(rmAmount, val).toFixed(2) : '0.00';
    setPaidAmount(newTotal);
  };

  const handlePartySelect = (id: string) => {
    setSelectedPartyId(id);
    const p = parties.find((item) => item._id === id);
    if (p) {
      setCustomerName(p.name);
      setPhone(p.phone || '');
    } else {
      setCustomerName('');
      setPhone('');
    }
  };

  // Submit Handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const payload = {
        partyId: selectedPartyId || undefined,
        customerName: customerName || 'কাউন্টার গ্রাহক',
        phone,
        date,
        rmAmount,
        rate,
        paidAmount,
        paymentAccountId: paymentAccountId || undefined,
        notes,
      };

      const res = await ApiClient.request('/rm/collection', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      if (res.success && res.data) {
        setSuccessResult(res.data);
        loadInitialData();
      } else {
        setError(res.message || 'RM সংগ্রহ সংরক্ষণ করতে সমস্যা হয়েছে');
      }
    } catch (err: any) {
      setError(err.message || 'Network error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
              <ArrowDownLeft className="w-5 h-5" />
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              RM সংগ্রহ (Malaysian Ringgit Collection)
            </h1>
          </div>
          <p className="text-xs text-slate-500 font-medium mt-1">
            গ্রাহকের কাছ থেকে RM সংগ্রহ করে হিসাব জমা করুন। মোট টাকা, পরিশোধ এবং বাকি স্বয়ংক্রিয়ভাবে হিসাব হয়।
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <Link
            href="/rm/stock"
            className="flex items-center space-x-1.5 px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-xs shadow-xs"
          >
            <Boxes className="w-3.5 h-3.5 text-blue-600" />
            <span>RM মজুত দেখুন</span>
          </Link>
          <Link
            href="/rm/sales"
            className="flex items-center space-x-1.5 px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs shadow-xs"
          >
            <span>+ RM বিক্রি করুন</span>
          </Link>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs font-semibold text-rose-700 flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Success Confirmation Card */}
      {successResult ? (
        <div className="rounded-3xl border border-emerald-200 bg-white p-8 text-center space-y-5 shadow-md shadow-emerald-500/10">
          <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 mx-auto flex items-center justify-center">
            <CheckCircle2 className="w-10 h-10" />
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900">
              RM সংগ্রহ সফলভাবে সম্পন্ন হয়েছে!
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              RM স্টক এবং গ্রাহক খতিয়ান স্বয়ংক্রিয়ভাবে আপডেট করা হয়েছে।
            </p>
          </div>

          <div className="max-w-md mx-auto bg-slate-50 border border-slate-200 rounded-2xl p-5 text-left font-mono text-xs space-y-2.5">
            <div className="flex justify-between">
              <span className="text-slate-500">ভাউচার নম্বর:</span>
              <span className="font-bold text-slate-900">{successResult.voucherNo}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">গ্রাহকের নাম:</span>
              <span className="font-bold text-slate-900">{successResult.customerName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">RM পরিমাণ:</span>
              <span className="font-bold text-emerald-700 text-sm">
                {formatNumber(parseFloat(successResult.rmAmount || '0').toLocaleString())} RM
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">ক্রয় রেট:</span>
              <span className="font-bold text-slate-900">
                ৳ {formatNumber(parseFloat(successResult.rate || '0').toFixed(2))} BDT
              </span>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-2 font-bold text-sm">
              <span className="text-slate-700">মোট টাকা:</span>
              <span className="text-slate-900">
                ৳ {formatNumber(parseFloat(successResult.totalCostBDT || '0').toLocaleString())} BDT
              </span>
            </div>
            <div className="flex justify-between text-emerald-700 font-semibold">
              <span>আজ পরিশোধ করা হয়েছে:</span>
              <span>৳ {formatNumber(parseFloat(successResult.paidAmount || '0').toLocaleString())} BDT</span>
            </div>
            {parseFloat(successResult.dueAmount || '0') > 0 ? (
              <div className="flex justify-between text-rose-600 font-bold border-t border-slate-200 pt-1.5">
                <span>গ্রাহকের বাকি পাওনা:</span>
                <span>৳ {formatNumber(parseFloat(successResult.dueAmount || '0').toLocaleString())} BDT</span>
              </div>
            ) : (
              <div className="flex justify-between text-emerald-600 font-bold border-t border-slate-200 pt-1.5">
                <span>পরিশোধের অবস্থা:</span>
                <span>সম্পূর্ণ পরিশোধিত (Paid)</span>
              </div>
            )}
            <div className="flex justify-between text-slate-400 text-[10px] pt-1">
              <span>বর্তমানে হাতে মোট RM:</span>
              <span className="font-bold text-slate-700">{formatNumber(successResult.currentRmStock)} RM</span>
            </div>
          </div>

          <div className="flex items-center justify-center space-x-3 pt-2">
            <button
              onClick={() => {
                setSuccessResult(null);
                setRmAmount('20000');
                setPaidAmount('400000');
              }}
              className="px-6 py-2.5 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700 shadow-md shadow-emerald-500/20"
            >
              + আরও RM সংগ্রহ করুন
            </button>
            <button
              onClick={() => window.print()}
              className="px-5 py-2.5 border border-slate-200 text-slate-700 rounded-xl text-xs font-bold hover:bg-slate-50 flex items-center space-x-1.5"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>রসিদ প্রিন্ট করুন</span>
            </button>
            <Link
              href="/rm/stock"
              className="px-5 py-2.5 border border-slate-200 text-slate-700 rounded-xl text-xs font-bold hover:bg-slate-50"
            >
              RM মজুত দেখুন
            </Link>
          </div>
        </div>
      ) : (
        /* Main RM Collection Form & Live Summary */
        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Form (2 Columns) */}
          <div className="lg:col-span-2 space-y-5 bg-white p-6 sm:p-7 rounded-3xl border border-slate-200/90 shadow-xs">
            <div className="flex items-center space-x-2 pb-3 border-b border-slate-100">
              <Coins className="w-5 h-5 text-emerald-600" />
              <h2 className="font-extrabold text-slate-900 text-base">
                RM সংগ্রহের বিবরণী (Collection Entry)
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* 1. গ্রাহকের নাম */}
              <div>
                <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                  গ্রাহকের নাম (Customer Name)
                </label>
                <select
                  value={selectedPartyId}
                  onChange={(e) => handlePartySelect(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-slate-800 font-semibold outline-none focus:border-blue-500 bg-white"
                >
                  <option value="">-- নতুন / কাউন্টার গ্রাহক --</option>
                  {parties.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.name} ({p.partyNo}) - {p.phone}
                    </option>
                  ))}
                </select>
                {!selectedPartyId && (
                  <input
                    type="text"
                    required
                    placeholder="গ্রাহকের নাম লিখুন..."
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="mt-2 w-full rounded-xl border border-slate-300 p-2 text-xs text-slate-800 font-medium outline-none focus:border-blue-500"
                  />
                )}
              </div>

              {/* 2. মোবাইল নম্বর ও তারিখ */}
              <div>
                <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                  মোবাইল নম্বর (Phone Number)
                </label>
                <input
                  type="text"
                  placeholder="+880 1711-000000"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono font-semibold text-slate-800 outline-none focus:border-blue-500"
                />
              </div>

              {/* 3. RM পরিমাণ */}
              <div>
                <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                  RM পরিমাণ (Malaysian Ringgit Quantity)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step="1"
                    min="1"
                    required
                    value={rmAmount}
                    onChange={(e) => handleRmChange(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 p-3 pr-12 text-base font-mono font-black text-slate-900 outline-none focus:border-emerald-500"
                  />
                  <span className="absolute right-3.5 top-3.5 text-xs font-bold text-slate-400 font-mono">
                    RM
                  </span>
                </div>
              </div>

              {/* 4. RM রেট */}
              <div>
                <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                  RM ক্রয় রেট (Rate in BDT)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={rate}
                    onChange={(e) => handleRateChange(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 p-3 pr-12 text-base font-mono font-black text-slate-900 outline-none focus:border-emerald-500"
                  />
                  <span className="absolute right-3.5 top-3.5 text-xs font-bold text-slate-400 font-mono">
                    BDT
                  </span>
                </div>
              </div>

              {/* 5. পরিশোধের তহবিল হিসাব */}
              <div>
                <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                  পরিশোধের তহবিল (Payment Source Account)
                </label>
                <select
                  value={paymentAccountId}
                  onChange={(e) => setPaymentAccountId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-slate-800 font-semibold outline-none focus:border-blue-500 bg-white"
                >
                  {accounts.map((a) => (
                    <option key={a._id} value={a._id}>
                      {a.accountName} - স্থিতি: ৳{parseFloat(a.balanceBDT || '0').toLocaleString()}
                    </option>
                  ))}
                </select>
              </div>

              {/* 6. পরিশোধিত নগদ টাকা */}
              <div>
                <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                  আজ পরিশোধিত টাকা (Paid Amount BDT)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={paidAmount}
                    onChange={(e) => setPaidAmount(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 p-3 pr-12 text-base font-mono font-black text-slate-900 outline-none focus:border-emerald-500"
                  />
                  <span className="absolute right-3.5 top-3.5 text-xs font-bold text-slate-400 font-mono">
                    ৳ BDT
                  </span>
                </div>
              </div>
            </div>

            {/* মন্তব্য */}
            <div className="pt-2">
              <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                মন্তব্য বা নোট (Optional Notes)
              </label>
              <input
                type="text"
                placeholder="যেমন: রহিম ভাই থেকে ২০,০০০ RM সংগ্রহ করা হলো..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-slate-800 outline-none focus:border-blue-500"
              />
            </div>
          </div>

          {/* Right Summary Card & Save Button */}
          <div className="space-y-4">
            <div className="bg-slate-900 text-white p-6 rounded-3xl border border-slate-800 shadow-xl space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  হিসাব সারসংক্ষেপ
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-400 border border-emerald-800">
                  RM সংগ্রহ
                </span>
              </div>

              <div className="space-y-2.5 text-xs font-mono">
                <div className="flex justify-between">
                  <span className="text-slate-400">RM পরিমাণ:</span>
                  <span className="font-bold text-white text-sm">
                    {formatNumber(parseFloat(rmAmount || '0').toLocaleString())} RM
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">প্রতি RM দর:</span>
                  <span className="font-bold text-white">৳ {formatNumber(rate || '0')} BDT</span>
                </div>

                <div className="border-t border-slate-800 pt-3">
                  <span className="text-[11px] text-slate-400 block mb-0.5">মোট মূল্য (Total BDT):</span>
                  <span className="text-2xl font-black text-emerald-400 tracking-tight block">
                    ৳ {formatNumber(parseFloat(totalCostBDT).toLocaleString())}
                  </span>
                </div>

                <div className="flex justify-between pt-1">
                  <span className="text-slate-400">আজ দেওয়া হচ্ছে:</span>
                  <span className="font-bold text-white">
                    ৳ {formatNumber(parseFloat(paidAmount || '0').toLocaleString())}
                  </span>
                </div>

                <div className="flex justify-between text-rose-400 font-bold border-t border-slate-800 pt-2">
                  <span>গ্রাহকের বাকি (Due):</span>
                  <span>৳ {formatNumber(parseFloat(dueAmountBDT).toLocaleString())}</span>
                </div>
              </div>

              <div className="pt-3">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-4 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-sm tracking-wide shadow-lg shadow-emerald-600/30 transition-all flex items-center justify-center space-x-2 cursor-pointer active:scale-98"
                >
                  <ArrowDownLeft className="w-5 h-5" />
                  <span>{loading ? 'সংরক্ষণ হচ্ছে...' : 'হিসাব সংরক্ষণ করুন'}</span>
                </button>
              </div>

              <p className="text-[10px] text-slate-400 text-center leading-relaxed">
                সংরক্ষণ নিশ্চিত করার সাথে সাথে RM মজুত বৃদ্ধি পাবে এবং গ্রাহকের বকেয়া সমন্বয় হবে।
              </p>
            </div>
          </div>
        </form>
      )}

      {/* Recent Collections Table */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center space-x-2">
            <History className="w-4 h-4 text-slate-500" />
            <h3 className="font-extrabold text-sm text-slate-900">
              সাম্প্রতিক RM সংগ্রহ রেজিস্টার (Recent Collections)
            </h3>
          </div>
          <span className="text-xs text-slate-400">সর্বশেষ লেনদেনসমূহ</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-400 text-[10px] uppercase font-bold tracking-wider">
                <th className="pb-2.5 font-semibold">ভাউচার / তারিখ</th>
                <th className="pb-2.5 font-semibold">গ্রাহকের নাম</th>
                <th className="pb-2.5 font-semibold text-right">RM পরিমাণ</th>
                <th className="pb-2.5 font-semibold text-right">ক্রয় দর</th>
                <th className="pb-2.5 font-semibold text-right">মোট টাকা</th>
                <th className="pb-2.5 font-semibold text-right">পরিশোধ</th>
                <th className="pb-2.5 font-semibold text-right">বাকি</th>
                <th className="pb-2.5 text-center">অবস্থা</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recentList.map((r) => (
                <tr key={r._id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-2.5 font-mono">
                    <span className="font-bold text-slate-900 block">{r.voucherNo}</span>
                    <span className="text-[10px] text-slate-400">
                      {new Date(r.createdAt).toLocaleDateString()}
                    </span>
                  </td>
                  <td className="py-2.5 font-bold text-slate-800">{r.partyName}</td>
                  <td className="py-2.5 text-right font-mono font-bold text-emerald-700">
                    {formatNumber(parseFloat(r.quantity?.$numberDecimal || r.quantity || '0').toLocaleString())} RM
                  </td>
                  <td className="py-2.5 text-right font-mono text-slate-700">
                    ৳{formatNumber(parseFloat(r.rate?.$numberDecimal || r.rate || '0').toFixed(2))}
                  </td>
                  <td className="py-2.5 text-right font-mono font-bold text-slate-900">
                    ৳{formatNumber(parseFloat(r.totalCostBDT?.$numberDecimal || r.totalCostBDT || '0').toLocaleString())}
                  </td>
                  <td className="py-2.5 text-right font-mono text-slate-700">
                    ৳{formatNumber(parseFloat(r.paidAmount?.$numberDecimal || r.paidAmount || '0').toLocaleString())}
                  </td>
                  <td className="py-2.5 text-right font-mono">
                    {parseFloat(r.dueAmount?.$numberDecimal || r.dueAmount || '0') > 0 ? (
                      <span className="font-bold text-rose-600">
                        ৳{formatNumber(parseFloat(r.dueAmount?.$numberDecimal || r.dueAmount || '0').toLocaleString())}
                      </span>
                    ) : (
                      <span className="text-emerald-600 font-semibold text-[10px] px-1.5 py-0.5 rounded bg-emerald-50">
                        পরিশোধিত
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 text-center">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        r.status === 'SETTLED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : r.status === 'PARTIAL'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {r.status === 'SETTLED' ? 'পরিশোধিত' : r.status === 'PARTIAL' ? 'আংশিক' : 'বাকি'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
