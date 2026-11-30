'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  TrendingUp,
  CheckCircle2,
  AlertCircle,
  FileText,
  Boxes,
  Printer,
  History,
  RotateCcw,
  ShieldCheck,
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

export default function RmSalesPage() {
  const { formatNumber } = useI18n();

  // Parties & Accounts
  const [buyers, setBuyers] = useState<PartyOption[]>([]);
  const [accounts, setAccounts] = useState<AccountOption[]>([]);
  const [selectedBuyerId, setSelectedBuyerId] = useState<string>('');
  const [buyerName, setBuyerName] = useState<string>('');
  const [phone, setPhone] = useState<string>('');

  // Stock State
  const [currentRmStock, setCurrentRmStock] = useState<string>('0');
  const [wacRate, setWacRate] = useState<string>('30.00');

  // Form Fields
  const [date, setDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [rmAmount, setRmAmount] = useState<string>('25000');
  const [rate, setRate] = useState<string>('31.00');
  const [receivedAmount, setReceivedAmount] = useState<string>('500000');
  const [receiptAccountId, setReceiptAccountId] = useState<string>('');
  const [notes, setNotes] = useState<string>('');

  // Execution State
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [successResult, setSuccessResult] = useState<any | null>(null);

  // Recent Sales List
  const [recentSales, setRecentSales] = useState<any[]>([]);

  const loadInitialData = async () => {
    try {
      // 1. Fetch Buyers (Dealers & Suppliers)
      const bRes = await ApiClient.request('/currency/parties');
      if (bRes.success && Array.isArray(bRes.data)) {
        const filtered = bRes.data.filter((p: any) => p.partyType === 'DEALER' || p.partyType === 'BUYER' || p.partyType === 'SUPPLIER');
        setBuyers(filtered);
        if (filtered.length > 0) {
          setSelectedBuyerId(filtered[0]._id);
          setBuyerName(filtered[0].name);
          setPhone(filtered[0].phone || '');
        }
      }

      // 2. Fetch Accounts
      const aRes = await ApiClient.request('/currency/accounts');
      if (aRes.success && Array.isArray(aRes.data)) {
        setAccounts(aRes.data);
        if (aRes.data.length > 0) {
          setReceiptAccountId(aRes.data[0]._id);
        }
      }

      // 3. Fetch Stock & WAC
      const sRes = await ApiClient.request('/rm/dashboard');
      if (sRes.success && sRes.data) {
        setCurrentRmStock(sRes.data.currentRmStock || '0');
        setWacRate(sRes.data.wacRate || '30.00');
      }

      // 4. Fetch Recent Sales
      const salRes = await ApiClient.request('/currency/sales?currency=MYR');
      if (salRes.success && Array.isArray(salRes.data)) {
        setRecentSales(salRes.data);
      }
    } catch (err) {
      console.error('Error loading initial data:', err);
    }
  };

  useEffect(() => {
    loadInitialData();
  }, []);

  // Real-time Calculations
  const totalSaleAmountBDT = rmAmount && rate ? DecimalMath.multiply(rmAmount, rate).toFixed(2) : '0.00';
  const dueAmountBDT = totalSaleAmountBDT && receivedAmount ? DecimalMath.subtract(totalSaleAmountBDT, receivedAmount).toFixed(2) : '0.00';

  // COGS & Estimated Profit
  const cogsBDT = rmAmount && wacRate ? DecimalMath.multiply(rmAmount, wacRate).toFixed(2) : '0.00';
  const estimatedProfitBDT = totalSaleAmountBDT && cogsBDT ? DecimalMath.subtract(totalSaleAmountBDT, cogsBDT).toFixed(2) : '0.00';

  // Insufficient Stock Validation Check
  const isStockInsufficient = parseFloat(rmAmount || '0') > parseFloat(currentRmStock || '0');

  const handleRmChange = (val: string) => {
    setRmAmount(val);
    const newTotal = val && rate ? DecimalMath.multiply(val, rate).toFixed(2) : '0.00';
    setReceivedAmount(newTotal);
  };

  const handleRateChange = (val: string) => {
    setRate(val);
    const newTotal = rmAmount && val ? DecimalMath.multiply(rmAmount, val).toFixed(2) : '0.00';
    setReceivedAmount(newTotal);
  };

  const handleBuyerSelect = (id: string) => {
    setSelectedBuyerId(id);
    const b = buyers.find((item) => item._id === id);
    if (b) {
      setBuyerName(b.name);
      setPhone(b.phone || '');
    } else {
      setBuyerName('');
      setPhone('');
    }
  };

  // Submit Handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (isStockInsufficient) {
      setError(`অপর্যাপ্ত RM মজুত! আপনার কাছে বর্তমানে মজুত আছে ${currentRmStock} RM, কিন্তু বিক্রির পরিমাণ ${rmAmount} RM।`);
      return;
    }

    setLoading(true);

    try {
      const payload = {
        partyId: selectedBuyerId || undefined,
        buyerName: buyerName || 'কাউন্টার ক্রেতা',
        phone,
        date,
        rmAmount,
        rate,
        receivedAmount,
        receiptAccountId: receiptAccountId || undefined,
        notes,
      };

      const res = await ApiClient.request('/rm/sale', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      if (res.success && res.data) {
        setSuccessResult(res.data);
        loadInitialData();
      } else {
        setError(res.message || 'RM বিক্রয় সংরক্ষণ করতে সমস্যা হয়েছে');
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
            <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
              <ArrowUpRight className="w-5 h-5" />
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              RM বিক্রি (Malaysian Ringgit Sale)
            </h1>
          </div>
          <p className="text-xs text-slate-500 font-medium mt-1">
            সংগৃহীত RM ক্রেতা বা ডিলারের কাছে বিক্রি করুন। রিয়েল-টাইম ক্রয়মূল্য (WAC) থেকে নিট লাভ হিসাব হয়।
          </p>
        </div>

        <div className="flex items-center space-x-2">
          {/* Current Stock Badge */}
          <div className="px-3.5 py-1.5 rounded-xl bg-slate-900 text-white font-mono text-xs flex items-center space-x-2 shadow-xs">
            <span className="text-slate-400">হাতে মজুত:</span>
            <span className="font-bold text-emerald-400">
              {formatNumber(parseFloat(currentRmStock).toLocaleString())} RM
            </span>
          </div>

          <Link
            href="/rm/collection"
            className="flex items-center space-x-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs shadow-xs"
          >
            <span>+ RM সংগ্রহ করুন</span>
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
        <div className="rounded-3xl border border-blue-200 bg-white p-8 text-center space-y-5 shadow-md shadow-blue-500/10">
          <div className="w-16 h-16 rounded-full bg-blue-100 text-blue-600 mx-auto flex items-center justify-center">
            <CheckCircle2 className="w-10 h-10" />
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900">
              RM বিক্রি সফলভাবে সম্পন্ন হয়েছে!
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              RM মজুত থেকে স্টক বিয়োগ করা হয়েছে এবং লাভ খতিয়ানে জমা হয়েছে।
            </p>
          </div>

          <div className="max-w-md mx-auto bg-slate-50 border border-slate-200 rounded-2xl p-5 text-left font-mono text-xs space-y-2.5">
            <div className="flex justify-between">
              <span className="text-slate-500">ভাউচার নম্বর:</span>
              <span className="font-bold text-slate-900">{successResult.voucherNo}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">ক্রেতার নাম:</span>
              <span className="font-bold text-slate-900">{successResult.buyerName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">RM পরিমাণ:</span>
              <span className="font-bold text-blue-700 text-sm">
                {formatNumber(parseFloat(successResult.rmAmount || '0').toLocaleString())} RM
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">বিক্রির দর (রেট):</span>
              <span className="font-bold text-slate-900">
                ৳ {formatNumber(parseFloat(successResult.rate || '0').toFixed(2))} BDT
              </span>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-2 font-bold text-sm">
              <span className="text-slate-700">মোট বিক্রয়মূল্য:</span>
              <span className="text-slate-900">
                ৳ {formatNumber(parseFloat(successResult.totalSaleAmountBDT || '0').toLocaleString())} BDT
              </span>
            </div>
            <div className="flex justify-between text-emerald-700 font-semibold">
              <span>আজ প্রাপ্ত টাকা:</span>
              <span>৳ {formatNumber(parseFloat(successResult.receivedAmount || '0').toLocaleString())} BDT</span>
            </div>
            {parseFloat(successResult.dueAmount || '0') > 0 ? (
              <div className="flex justify-between text-rose-600 font-bold border-t border-slate-200 pt-1.5">
                <span>ক্রেতার বাকি (Receivable):</span>
                <span>৳ {formatNumber(parseFloat(successResult.dueAmount || '0').toLocaleString())} BDT</span>
              </div>
            ) : (
              <div className="flex justify-between text-emerald-600 font-bold border-t border-slate-200 pt-1.5">
                <span>পরিশোধের অবস্থা:</span>
                <span>সম্পূর্ণ নগদ প্রাপ্ত (Received)</span>
              </div>
            )}
            <div className="flex justify-between text-emerald-700 font-bold border-t border-slate-200 pt-2">
              <span>অর্জিত ব্যবসায়িক লাভ:</span>
              <span>+৳ {formatNumber(parseFloat(successResult.profitBDT || '0').toLocaleString())} BDT</span>
            </div>
            <div className="flex justify-between text-slate-400 text-[10px] pt-1">
              <span>বর্তমানে হাতে অবশিষ্ট RM:</span>
              <span className="font-bold text-slate-700">{formatNumber(successResult.currentRmStock)} RM</span>
            </div>
          </div>

          <div className="flex items-center justify-center space-x-3 pt-2">
            <button
              onClick={() => {
                setSuccessResult(null);
                setRmAmount('25000');
                setReceivedAmount('500000');
              }}
              className="px-6 py-2.5 bg-blue-600 text-white rounded-xl text-xs font-bold hover:bg-blue-700 shadow-md shadow-blue-500/20"
            >
              + আরও RM বিক্রি করুন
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
        /* Main RM Sales Form */
        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Form (2 Columns) */}
          <div className="lg:col-span-2 space-y-5 bg-white p-6 sm:p-7 rounded-3xl border border-slate-200/90 shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center space-x-2">
                <TrendingUp className="w-5 h-5 text-blue-600" />
                <h2 className="font-extrabold text-slate-900 text-base">
                  RM বিক্রির বিবরণী (Sales Entry)
                </h2>
              </div>

              {isStockInsufficient && (
                <div className="flex items-center space-x-1 text-rose-600 font-bold text-xs bg-rose-50 px-2.5 py-1 rounded-lg border border-rose-200">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>মজুতের চেয়ে বেশি পরিমাণ!</span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* 1. ক্রেতার নাম */}
              <div>
                <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                  ক্রেতার নাম (Buyer / Dealer Name)
                </label>
                <select
                  value={selectedBuyerId}
                  onChange={(e) => handleBuyerSelect(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-slate-800 font-semibold outline-none focus:border-blue-500 bg-white"
                >
                  <option value="">-- নতুন / কাউন্টার ক্রেতা --</option>
                  {buyers.map((b) => (
                    <option key={b._id} value={b._id}>
                      {b.name} ({b.partyNo}) - {b.phone}
                    </option>
                  ))}
                </select>
                {!selectedBuyerId && (
                  <input
                    type="text"
                    required
                    placeholder="ক্রেতার নাম লিখুন..."
                    value={buyerName}
                    onChange={(e) => setBuyerName(e.target.value)}
                    className="mt-2 w-full rounded-xl border border-slate-300 p-2 text-xs text-slate-800 font-medium outline-none focus:border-blue-500"
                  />
                )}
              </div>

              {/* 2. মোবাইল নম্বর */}
              <div>
                <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                  মোবাইল নম্বর (Phone Number)
                </label>
                <input
                  type="text"
                  placeholder="+880 1819-000000"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono font-semibold text-slate-800 outline-none focus:border-blue-500"
                />
              </div>

              {/* 3. কত RM বিক্রি করছেন */}
              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <label className="text-xs font-extrabold text-slate-700">
                    কত RM বিক্রি করছেন (RM Quantity)
                  </label>
                  <span className="text-[10px] text-slate-500 font-mono">
                    মজুত: {formatNumber(currentRmStock)} RM
                  </span>
                </div>
                <div className="relative">
                  <input
                    type="number"
                    step="1"
                    min="1"
                    required
                    value={rmAmount}
                    onChange={(e) => handleRmChange(e.target.value)}
                    className={`w-full rounded-xl border p-3 pr-12 text-base font-mono font-black outline-none transition-colors ${
                      isStockInsufficient
                        ? 'border-rose-500 bg-rose-50/40 text-rose-900 focus:border-rose-600'
                        : 'border-slate-300 text-slate-900 focus:border-blue-500'
                    }`}
                  />
                  <span className="absolute right-3.5 top-3.5 text-xs font-bold text-slate-400 font-mono">
                    RM
                  </span>
                </div>
              </div>

              {/* 4. বিক্রির রেট */}
              <div>
                <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                  বিক্রির রেট (Selling Rate BDT)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={rate}
                    onChange={(e) => handleRateChange(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 p-3 pr-12 text-base font-mono font-black text-slate-900 outline-none focus:border-blue-500"
                  />
                  <span className="absolute right-3.5 top-3.5 text-xs font-bold text-slate-400 font-mono">
                    BDT
                  </span>
                </div>
              </div>

              {/* 5. কোন হিসাবে টাকা জমা হচ্ছে */}
              <div>
                <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                  টাকা জমা হিসাব (Deposit Destination Account)
                </label>
                <select
                  value={receiptAccountId}
                  onChange={(e) => setReceiptAccountId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-slate-800 font-semibold outline-none focus:border-blue-500 bg-white"
                >
                  {accounts.map((a) => (
                    <option key={a._id} value={a._id}>
                      {a.accountName} - স্থিতি: ৳{parseFloat(a.balanceBDT || '0').toLocaleString()}
                    </option>
                  ))}
                </select>
              </div>

              {/* 6. কত টাকা পেয়েছেন */}
              <div>
                <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                  আজ প্রাপ্ত টাকা (Received Amount BDT)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={receivedAmount}
                    onChange={(e) => setReceivedAmount(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 p-3 pr-12 text-base font-mono font-black text-slate-900 outline-none focus:border-blue-500"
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
                মন্তব্য বা বিবরণ (Optional Notes)
              </label>
              <input
                type="text"
                placeholder="যেমন: করিম এক্সচেঞ্জ এর নিকট ২৫,০০০ RM বিক্রি..."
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
                  বিক্রয় সারসংক্ষেপ
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-950 text-blue-400 border border-blue-800">
                  RM বিক্রি
                </span>
              </div>

              <div className="space-y-2.5 text-xs font-mono">
                <div className="flex justify-between">
                  <span className="text-slate-400">বিক্রির পরিমাণ:</span>
                  <span className="font-bold text-white text-sm">
                    {formatNumber(parseFloat(rmAmount || '0').toLocaleString())} RM
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">প্রতি RM দর:</span>
                  <span className="font-bold text-white">৳ {formatNumber(rate || '0')} BDT</span>
                </div>

                <div className="border-t border-slate-800 pt-3">
                  <span className="text-[11px] text-slate-400 block mb-0.5">মোট বিক্রয়মূল্য (Sales BDT):</span>
                  <span className="text-2xl font-black text-blue-400 tracking-tight block">
                    ৳ {formatNumber(parseFloat(totalSaleAmountBDT).toLocaleString())}
                  </span>
                </div>

                <div className="flex justify-between pt-1">
                  <span className="text-slate-400">আজ নগদ প্রাপ্তি:</span>
                  <span className="font-bold text-white">
                    ৳ {formatNumber(parseFloat(receivedAmount || '0').toLocaleString())}
                  </span>
                </div>

                {parseFloat(dueAmountBDT) > 0 && (
                  <div className="flex justify-between text-rose-400 font-bold border-t border-slate-800 pt-2">
                    <span>ক্রেতার বাকি (Due):</span>
                    <span>৳ {formatNumber(parseFloat(dueAmountBDT).toLocaleString())}</span>
                  </div>
                )}

                <div className="flex justify-between text-emerald-400 font-bold border-t border-slate-800 pt-2 text-sm">
                  <span>অনুমিত ব্যবসায়িক লাভ:</span>
                  <span>+৳ {formatNumber(parseFloat(estimatedProfitBDT).toLocaleString())}</span>
                </div>
              </div>

              <div className="pt-3">
                <button
                  type="submit"
                  disabled={loading || isStockInsufficient}
                  className={`w-full py-4 rounded-2xl font-black text-sm tracking-wide shadow-lg transition-all flex items-center justify-center space-x-2 ${
                    isStockInsufficient
                      ? 'bg-slate-700 text-slate-400 cursor-not-allowed'
                      : 'bg-blue-600 hover:bg-blue-500 text-white shadow-blue-600/30 cursor-pointer active:scale-98'
                  }`}
                >
                  <ArrowUpRight className="w-5 h-5" />
                  <span>
                    {loading
                      ? 'সংরক্ষণ হচ্ছে...'
                      : isStockInsufficient
                      ? 'অপর্যাপ্ত RM মজুত'
                      : 'বিক্রির হিসাব সংরক্ষণ করুন'}
                  </span>
                </button>
              </div>

              <p className="text-[10px] text-slate-400 text-center leading-relaxed">
                বিক্রি নিশ্চিত করার সাথে সাথে RM মজুত কমে যাবে এবং লাভ হিসাব স্বয়ংক্রিয়ভাবে আপডেট হবে।
              </p>
            </div>
          </div>
        </form>
      )}

      {/* Recent Sales Table */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center space-x-2">
            <History className="w-4 h-4 text-slate-500" />
            <h3 className="font-extrabold text-sm text-slate-900">
              সাম্প্রতিক RM বিক্রি রেজিস্টার (Recent Sales)
            </h3>
          </div>
          <span className="text-xs text-slate-400">সর্বশেষ বিক্রয়সমূহ</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-400 text-[10px] uppercase font-bold tracking-wider">
                <th className="pb-2.5 font-semibold">ভাউচার / তারিখ</th>
                <th className="pb-2.5 font-semibold">ক্রেতার নাম</th>
                <th className="pb-2.5 font-semibold text-right">RM পরিমাণ</th>
                <th className="pb-2.5 font-semibold text-right">বিক্রি দর</th>
                <th className="pb-2.5 font-semibold text-right">মোট বিক্রয়মূল্য</th>
                <th className="pb-2.5 font-semibold text-right">প্রাপ্ত টাকা</th>
                <th className="pb-2.5 font-semibold text-right">বাকি</th>
                <th className="pb-2.5 font-semibold text-right">লাভ</th>
                <th className="pb-2.5 text-center">অবস্থা</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recentSales.map((s) => (
                <tr key={s._id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-2.5 font-mono">
                    <span className="font-bold text-slate-900 block">{s.saleNo || s.voucherNo}</span>
                    <span className="text-[10px] text-slate-400">
                      {new Date(s.createdAt).toLocaleDateString()}
                    </span>
                  </td>
                  <td className="py-2.5 font-bold text-slate-800">{s.customerName || s.partyName}</td>
                  <td className="py-2.5 text-right font-mono font-bold text-blue-700">
                    {formatNumber(parseFloat(s.quantity?.$numberDecimal || s.quantity || '0').toLocaleString())} RM
                  </td>
                  <td className="py-2.5 text-right font-mono text-slate-700">
                    ৳{formatNumber(parseFloat(s.sellingRate?.$numberDecimal || s.sellingRate || s.rate || '0').toFixed(2))}
                  </td>
                  <td className="py-2.5 text-right font-mono font-bold text-slate-900">
                    ৳{formatNumber(parseFloat(s.totalSaleAmountBDT?.$numberDecimal || s.totalSaleAmountBDT || '0').toLocaleString())}
                  </td>
                  <td className="py-2.5 text-right font-mono text-slate-700">
                    ৳{formatNumber(parseFloat(s.receivedAmount?.$numberDecimal || s.receivedAmount || '0').toLocaleString())}
                  </td>
                  <td className="py-2.5 text-right font-mono">
                    {parseFloat(s.dueAmount?.$numberDecimal || s.dueAmount || '0') > 0 ? (
                      <span className="font-bold text-rose-600">
                        ৳{formatNumber(parseFloat(s.dueAmount?.$numberDecimal || s.dueAmount || '0').toLocaleString())}
                      </span>
                    ) : (
                      <span className="text-emerald-600 font-semibold text-[10px] px-1.5 py-0.5 rounded bg-emerald-50">
                        পরিশোধিত
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 text-right font-mono font-bold text-emerald-600">
                    +৳{formatNumber(parseFloat(s.grossProfitBDT?.$numberDecimal || s.grossProfitBDT || '0').toLocaleString())}
                  </td>
                  <td className="py-2.5 text-center">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        s.status === 'SETTLED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : s.status === 'PARTIAL'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {s.status === 'SETTLED' ? 'পরিশোধিত' : s.status === 'PARTIAL' ? 'আংশিক' : 'বাকি'}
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
