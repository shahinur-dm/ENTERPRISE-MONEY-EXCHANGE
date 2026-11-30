'use client';

import React, { useState, useEffect } from 'react';
import {
  Wallet,
  Building2,
  ArrowDownLeft,
  ArrowUpRight,
  RefreshCw,
  PlusCircle,
  ArrowRightLeft,
  Receipt,
  History,
  AlertCircle,
  CheckCircle2,
  X,
  CreditCard,
  Banknote,
  DollarSign,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';

interface Account {
  _id: string;
  accountNo: string;
  name: string;
  type: string;
  balanceBDT: string;
  bankName: string;
}

interface Expense {
  _id: string;
  expenseNo: string;
  category: string;
  amountBDT: string;
  accountName: string;
  description: string;
  createdAt: string;
}

interface FinancialTx {
  _id: string;
  transactionNo: string;
  transactionType: string;
  direction: string;
  amountBDT: string;
  referenceVoucher: string;
  notes: string;
  createdAt: string;
}

interface CashData {
  totalCashDrawerBDT: string;
  totalVaultBDT: string;
  totalBanksBDT: string;
  totalLiquidityBDT: string;

  totalCashInToday: string;
  todaySalesReceived: string;
  todayBuyerReceipts: string;

  totalCashOutToday: string;
  todayCollectionsPaid: string;
  todayCustomerPayments: string;
  todayExpenses: string;
  netCashFlowToday: string;

  accounts: Account[];
  recentExpenses: Expense[];
  recentTransactions: FinancialTx[];
}

export default function RmCashPage() {
  const [loading, setLoading] = useState(true);
  const [cashData, setCashData] = useState<CashData | null>(null);

  // Expense Modal State
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [expenseAmount, setExpenseAmount] = useState('');
  const [expenseCategory, setExpenseCategory] = useState('অফিস খরচ');
  const [expenseAccountId, setExpenseAccountId] = useState('');
  const [expenseDesc, setExpenseDesc] = useState('');
  const [expenseLoading, setExpenseLoading] = useState(false);
  const [expenseError, setExpenseError] = useState('');
  const [expenseSuccess, setExpenseSuccess] = useState('');

  // Transfer Modal State
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [fromAccountId, setFromAccountId] = useState('');
  const [toAccountId, setToAccountId] = useState('');
  const [transferAmount, setTransferAmount] = useState('');
  const [transferNotes, setTransferNotes] = useState('');
  const [transferLoading, setTransferLoading] = useState(false);
  const [transferError, setTransferError] = useState('');
  const [transferSuccess, setTransferSuccess] = useState('');

  const fetchCashDetails = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/v1/rm/cash');
      const data = await res.json();
      if (data.success) {
        setCashData(data.data);
        if (data.data.accounts && data.data.accounts.length > 0) {
          const defaultCash = data.data.accounts.find((a: any) => a.type === 'CASH_REGISTER');
          if (defaultCash) {
            setExpenseAccountId(defaultCash._id);
            setFromAccountId(defaultCash._id);
          }
          const defaultBank = data.data.accounts.find((a: any) => a.type === 'BANK_ACCOUNT');
          if (defaultBank) {
            setToAccountId(defaultBank._id);
          }
        }
      }
    } catch (err) {
      console.error('Failed to fetch cash details:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCashDetails();
  }, []);

  const handleExpenseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setExpenseError('');
    setExpenseSuccess('');

    if (!expenseAmount || parseFloat(expenseAmount) <= 0) {
      setExpenseError('খরচের সঠিক পরিমাণ লিখুন');
      return;
    }
    if (!expenseDesc.trim()) {
      setExpenseError('খরচের সংক্ষিপ্ত বিবরণ লিখুন');
      return;
    }

    try {
      setExpenseLoading(true);
      const res = await fetch('/api/v1/rm/expense', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: expenseAmount,
          category: expenseCategory,
          paymentAccountId: expenseAccountId,
          description: expenseDesc,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'খরচ লিপিবদ্ধ করতে ব্যর্থ হয়েছে');
      }

      setExpenseSuccess(data.message || 'খরচ সফলভাবে সম্পন্ন হয়েছে');
      setExpenseAmount('');
      setExpenseDesc('');
      setTimeout(() => {
        setShowExpenseModal(false);
        setExpenseSuccess('');
        fetchCashDetails();
      }, 1200);
    } catch (err: any) {
      setExpenseError(err.message || 'ত্রুটি ঘটেছে');
    } finally {
      setExpenseLoading(false);
    }
  };

  const handleTransferSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTransferError('');
    setTransferSuccess('');

    if (!fromAccountId || !toAccountId) {
      setTransferError('উভয় অ্যাকাউন্ট নির্বাচন করুন');
      return;
    }
    if (fromAccountId === toAccountId) {
      setTransferError('উৎস এবং গন্তব্য অ্যাকাউন্ট ভিন্ন হতে হবে');
      return;
    }
    if (!transferAmount || parseFloat(transferAmount) <= 0) {
      setTransferError('স্থানান্তরের সঠিক পরিমাণ লিখুন');
      return;
    }

    try {
      setTransferLoading(true);
      const res = await fetch('/api/v1/rm/transfer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fromAccountId,
          toAccountId,
          amount: transferAmount,
          notes: transferNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'স্থানান্তর ব্যর্থ হয়েছে');
      }

      setTransferSuccess(data.message || 'স্থানান্তর সফল হয়েছে');
      setTransferAmount('');
      setTransferNotes('');
      setTimeout(() => {
        setShowTransferModal(false);
        setTransferSuccess('');
        fetchCashDetails();
      }, 1200);
    } catch (err: any) {
      setTransferError(err.message || 'ত্রুটি ঘটেছে');
    } finally {
      setTransferLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border/60 pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="h-10 w-10 rounded-xl bg-emerald-600/10 text-emerald-600 flex items-center justify-center font-bold text-xl">
              <Banknote className="h-6 w-6 text-emerald-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                টাকা-পয়সার হিসাব (Cash & Bank Management)
              </h1>
              <p className="text-sm text-muted-foreground mt-0.5">
                ক্যাশ কাউন্টার, ভল্ট, ব্যাংক অ্যাকাউন্ট এবং দৈনিক খরচের সম্পূর্ণ হিসাব
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => setShowExpenseModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-600 text-white font-medium text-sm hover:bg-rose-700 transition shadow-sm"
          >
            <Receipt className="h-4 w-4" />
            + খরচ যোগ করুন (Add Expense)
          </button>
          <button
            onClick={() => setShowTransferModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 text-white font-medium text-sm hover:bg-blue-700 transition shadow-sm"
          >
            <ArrowRightLeft className="h-4 w-4" />
            টাকা স্থানান্তর (Transfer)
          </button>
          <button
            onClick={fetchCashDetails}
            disabled={loading}
            className="inline-flex items-center gap-2 px-3 py-2.5 rounded-xl border border-border bg-card hover:bg-muted/50 text-slate-700 dark:text-slate-200 text-sm font-medium transition"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            রিফ্রেশ
          </button>
        </div>
      </div>

      {/* Account Balances Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Counter Cash Drawer */}
        <div className="p-5 rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white shadow-md relative overflow-hidden">
          <div className="flex justify-between items-start">
            <span className="text-xs uppercase tracking-wider font-semibold text-emerald-100">
              কাউন্টার ক্যাশ ড্রয়ার (Cash Drawer)
            </span>
            <span className="p-1.5 rounded-lg bg-white/20">
              <Wallet className="h-4 w-4 text-white" />
            </span>
          </div>
          <div className="mt-3 text-3xl font-extrabold tracking-tight">
            {loading ? '...' : `৳ ${Number(cashData?.totalCashDrawerBDT || 0).toLocaleString()}`}
          </div>
          <div className="mt-2 text-xs text-emerald-100">আজকের লেনদেনের ক্যাশ ড্রয়ার ব্যালেন্স</div>
        </div>

        {/* Card 2: Central Vault */}
        <div className="p-5 rounded-2xl bg-card border border-border/80 shadow-sm">
          <div className="flex justify-between items-start text-muted-foreground">
            <span className="text-xs uppercase tracking-wider font-semibold">মেইন ভল্ট ব্যালেন্স (Vault)</span>
            <Building2 className="h-4 w-4 text-slate-400" />
          </div>
          <div className="mt-3 text-2xl font-bold text-slate-900 dark:text-white">
            {loading ? '...' : `৳ ${Number(cashData?.totalVaultBDT || 0).toLocaleString()}`}
          </div>
          <div className="mt-2 text-xs text-slate-500">ভল্ট রিজার্ভ নগদ তহবিল</div>
        </div>

        {/* Card 3: Banks Total */}
        <div className="p-5 rounded-2xl bg-card border border-border/80 shadow-sm">
          <div className="flex justify-between items-start text-muted-foreground">
            <span className="text-xs uppercase tracking-wider font-semibold">ব্যাংক অ্যাকাউন্ট ব্যালেন্স</span>
            <CreditCard className="h-4 w-4 text-blue-500" />
          </div>
          <div className="mt-3 text-2xl font-bold text-blue-600 dark:text-blue-400">
            {loading ? '...' : `৳ ${Number(cashData?.totalBanksBDT || 0).toLocaleString()}`}
          </div>
          <div className="mt-2 text-xs text-slate-500">সকল ব্যাংক অ্যাকাউন্ট মিলিয়ে মোট ব্যালেন্স</div>
        </div>

        {/* Card 4: Total Liquidity */}
        <div className="p-5 rounded-2xl bg-card border border-border/80 shadow-sm">
          <div className="flex justify-between items-start text-muted-foreground">
            <span className="text-xs uppercase tracking-wider font-semibold">মোট তরল সম্পদ (Cash & Bank)</span>
            <span className="text-xs font-bold text-emerald-700 bg-emerald-100 dark:bg-emerald-950/60 px-2 py-0.5 rounded">
              মোট তহবিল
            </span>
          </div>
          <div className="mt-3 text-2xl font-bold text-slate-900 dark:text-white">
            {loading ? '...' : `৳ ${Number(cashData?.totalLiquidityBDT || 0).toLocaleString()}`}
          </div>
          <div className="mt-2 text-xs text-slate-500">ক্যাশ + ভল্ট + ব্যাংক</div>
        </div>
      </div>

      {/* Today Cash Flow Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Cash Inflows */}
        <div className="p-5 rounded-2xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/60 dark:border-emerald-900/40 space-y-3">
          <div className="flex items-center justify-between font-bold text-sm text-emerald-800 dark:text-emerald-300">
            <span className="flex items-center gap-1.5">
              <ArrowDownLeft className="h-4 w-4 text-emerald-600" /> আজ মোট নগদ প্রাপ্তি (Cash In)
            </span>
            <span className="text-lg">৳ {Number(cashData?.totalCashInToday || 0).toLocaleString()}</span>
          </div>
          <div className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300 pt-1 border-t border-emerald-200/50">
            <div className="flex justify-between">
              <span>RM বিক্রির তাৎক্ষণিক টাকা:</span>
              <span className="font-semibold">৳ {Number(cashData?.todaySalesReceived || 0).toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span>ক্রেতাদের বকেয়া পরিশোধ বাবদ:</span>
              <span className="font-semibold">৳ {Number(cashData?.todayBuyerReceipts || 0).toLocaleString()}</span>
            </div>
          </div>
        </div>

        {/* Cash Outflows */}
        <div className="p-5 rounded-2xl bg-rose-50/50 dark:bg-rose-950/20 border border-rose-200/60 dark:border-rose-900/40 space-y-3">
          <div className="flex items-center justify-between font-bold text-sm text-rose-800 dark:text-rose-300">
            <span className="flex items-center gap-1.5">
              <ArrowUpRight className="h-4 w-4 text-rose-600" /> আজ মোট নগদ প্রদান (Cash Out)
            </span>
            <span className="text-lg">৳ {Number(cashData?.totalCashOutToday || 0).toLocaleString()}</span>
          </div>
          <div className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300 pt-1 border-t border-rose-200/50">
            <div className="flex justify-between">
              <span>RM ক্রয়ে গ্রাহকদের দেওয়া:</span>
              <span className="font-semibold">৳ {Number(cashData?.todayCollectionsPaid || 0).toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span>গ্রাহকদের পূর্বের বকেয়া পরিশোধ:</span>
              <span className="font-semibold">৳ {Number(cashData?.todayCustomerPayments || 0).toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span>আজকের সাধারণ ব্যবসায়িক খরচ:</span>
              <span className="font-semibold text-rose-600">৳ {Number(cashData?.todayExpenses || 0).toLocaleString()}</span>
            </div>
          </div>
        </div>

        {/* Net Flow */}
        <div className="p-5 rounded-2xl bg-card border border-border/80 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-muted-foreground text-xs uppercase font-semibold">
              <span>আজকের নিট ক্যাশ ফ্লো</span>
              {parseFloat(cashData?.netCashFlowToday || '0') >= 0 ? (
                <TrendingUp className="h-4 w-4 text-emerald-500" />
              ) : (
                <TrendingDown className="h-4 w-4 text-rose-500" />
              )}
            </div>
            <div
              className={`mt-3 text-3xl font-extrabold ${
                parseFloat(cashData?.netCashFlowToday || '0') >= 0 ? 'text-emerald-600' : 'text-rose-600'
              }`}
            >
              ৳ {Number(cashData?.netCashFlowToday || 0).toLocaleString()}
            </div>
          </div>
          <p className="text-xs text-slate-500 mt-2">
            আজ প্রাপ্ত মোট টাকা থেকে প্রদত্ত মোট টাকার বাদ দিয়ে নগদ স্থিতি
          </p>
        </div>
      </div>

      {/* Accounts List Table */}
      <div className="bg-card border border-border/80 rounded-2xl p-5 shadow-sm space-y-4">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <CreditCard className="h-5 w-5 text-slate-500" />
          সকল নগদ ও ব্যাংক অ্যাকাউন্টের বিবরণ (Active Accounts)
        </h2>
        <div className="overflow-x-auto rounded-xl border border-border/60">
          <table className="w-full text-left text-sm">
            <thead className="bg-muted/50 text-slate-700 dark:text-slate-300 font-semibold text-xs border-b border-border/80">
              <tr>
                <th className="py-3 px-4">অ্যাকাউন্টের নাম</th>
                <th className="py-3 px-4">ধরন (Type)</th>
                <th className="py-3 px-4">ব্যাংক / প্রতিষ্ঠানের নাম</th>
                <th className="py-3 px-4 text-right">বর্তমান ব্যালেন্স</th>
                <th className="py-3 px-4 text-center">অ্যাকশন</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-muted-foreground">
                    অ্যাকাউন্ট লোড হচ্ছে...
                  </td>
                </tr>
              ) : (
                (cashData?.accounts || []).map((acc) => (
                  <tr key={acc._id} className="hover:bg-muted/30 transition">
                    <td className="py-3 px-4 font-semibold text-slate-800 dark:text-slate-200">
                      {acc.name}
                    </td>
                    <td className="py-3 px-4">
                      <span className="text-xs px-2 py-0.5 rounded font-medium bg-muted text-slate-700 dark:text-slate-300">
                        {acc.type === 'CASH_REGISTER'
                          ? 'কাউন্টার ড্রয়ার'
                          : acc.type === 'VAULT'
                          ? 'মেইন ভল্ট'
                          : 'ব্যাংক অ্যাকাউন্ট'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs text-muted-foreground">
                      {acc.bankName || 'নিজস্ব অফিস'}
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-slate-900 dark:text-white">
                      ৳ {Number(acc.balanceBDT).toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <button
                        onClick={() => {
                          setFromAccountId(acc._id);
                          setShowTransferModal(true);
                        }}
                        className="text-xs text-blue-600 hover:text-blue-800 font-semibold"
                      >
                        টাকা পাঠান
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Two Column Section: Expenses and Transactions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Expenses */}
        <div className="bg-card border border-border/80 rounded-2xl p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
              <Receipt className="h-4 w-4 text-rose-500" />
              সর্বশেষ খরচসমূহ (Recent Expenses)
            </h3>
            <button
              onClick={() => setShowExpenseModal(true)}
              className="text-xs text-rose-600 font-bold hover:underline"
            >
              + নতুন খরচ
            </button>
          </div>

          <div className="overflow-x-auto rounded-xl border border-border/60">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/50 text-slate-600 dark:text-slate-400 font-semibold border-b border-border/80">
                <tr>
                  <th className="py-2.5 px-3">তারিখ</th>
                  <th className="py-2.5 px-3">খাত / বিবরণ</th>
                  <th className="py-2.5 px-3">অ্যাকাউন্ট</th>
                  <th className="py-2.5 px-3 text-right">টাকা</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {loading ? (
                  <tr>
                    <td colSpan={4} className="py-6 text-center text-muted-foreground">
                      লোড হচ্ছে...
                    </td>
                  </tr>
                ) : (cashData?.recentExpenses || []).length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-6 text-center text-muted-foreground">
                      কোনো খরচের রেকর্ড নেই
                    </td>
                  </tr>
                ) : (
                  (cashData?.recentExpenses || []).map((exp) => (
                    <tr key={exp._id} className="hover:bg-muted/30">
                      <td className="py-2.5 px-3 text-muted-foreground whitespace-nowrap">
                        {new Date(exp.createdAt).toLocaleDateString('bn-BD', {
                          day: '2-digit',
                          month: 'short',
                        })}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-slate-800 dark:text-slate-200">{exp.category}</div>
                        <div className="text-[11px] text-muted-foreground truncate max-w-[150px]">
                          {exp.description}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-muted-foreground">{exp.accountName}</td>
                      <td className="py-2.5 px-3 text-right font-bold text-rose-600">
                        ৳ {Number(exp.amountBDT).toLocaleString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Financial Transactions */}
        <div className="bg-card border border-border/80 rounded-2xl p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
              <History className="h-4 w-4 text-blue-500" />
              নগদ লেনদেন রেজিস্টার (Cash Transactions)
            </h3>
          </div>

          <div className="overflow-x-auto rounded-xl border border-border/60">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/50 text-slate-600 dark:text-slate-400 font-semibold border-b border-border/80">
                <tr>
                  <th className="py-2.5 px-3">তারিখ</th>
                  <th className="py-2.5 px-3">ভাউচার / বিবরণ</th>
                  <th className="py-2.5 px-3">ধরন</th>
                  <th className="py-2.5 px-3 text-right">টাকা</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {loading ? (
                  <tr>
                    <td colSpan={4} className="py-6 text-center text-muted-foreground">
                      লোড হচ্ছে...
                    </td>
                  </tr>
                ) : (cashData?.recentTransactions || []).length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-6 text-center text-muted-foreground">
                      কোনো লেনদেনের রেকর্ড নেই
                    </td>
                  </tr>
                ) : (
                  (cashData?.recentTransactions || []).map((tx) => (
                    <tr key={tx._id} className="hover:bg-muted/30">
                      <td className="py-2.5 px-3 text-muted-foreground whitespace-nowrap">
                        {new Date(tx.createdAt).toLocaleDateString('bn-BD', {
                          day: '2-digit',
                          month: 'short',
                        })}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-slate-800 dark:text-slate-200">
                          {tx.referenceVoucher || tx.transactionNo}
                        </div>
                        <div className="text-[11px] text-muted-foreground truncate max-w-[150px]">
                          {tx.notes}
                        </div>
                      </td>
                      <td className="py-2.5 px-3">
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                            tx.direction === 'IN'
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                          }`}
                        >
                          {tx.direction === 'IN' ? 'জমা (+)' : 'খরচ (-)'}
                        </span>
                      </td>
                      <td
                        className={`py-2.5 px-3 text-right font-bold ${
                          tx.direction === 'IN' ? 'text-emerald-600' : 'text-rose-600'
                        }`}
                      >
                        ৳ {Number(tx.amountBDT).toLocaleString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Add Expense Modal */}
      {showExpenseModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-2xl w-full max-w-md shadow-2xl p-6 relative animate-in fade-in zoom-in-95">
            <button
              onClick={() => setShowExpenseModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-1 rounded-lg"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2.5 mb-4">
              <div className="h-9 w-9 rounded-xl bg-rose-100 dark:bg-rose-900/50 text-rose-600 flex items-center justify-center">
                <Receipt className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-bold text-lg text-slate-900 dark:text-white">
                  নতুন খরচ যোগ করুন (Add Expense)
                </h3>
                <p className="text-xs text-muted-foreground">ব্যবসায়িক খরচের হিসাব সংরক্ষণ</p>
              </div>
            </div>

            {expenseError && (
              <div className="p-3 mb-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{expenseError}</span>
              </div>
            )}
            {expenseSuccess && (
              <div className="p-3 mb-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 text-emerald-700 dark:text-emerald-300 text-xs flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{expenseSuccess}</span>
              </div>
            )}

            <form onSubmit={handleExpenseSubmit} className="space-y-4 text-sm">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  খরচের খাত *
                </label>
                <select
                  value={expenseCategory}
                  onChange={(e) => setExpenseCategory(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-rose-500"
                >
                  <option value="অফিস খরচ">অফিস খরচ (General Office)</option>
                  <option value="চা-নাস্তা ও আপ্যায়ন">চা-নাস্তা ও আপ্যায়ন (Refreshment)</option>
                  <option value="অফিস ভাড়া">অফিস ভাড়া (Office Rent)</option>
                  <option value="বিদ্যুৎ ও ইন্টারনেট বিল">বিদ্যুৎ ও ইন্টারনেট বিল (Utilities)</option>
                  <option value="পরিবহন ও যাতায়াত">পরিবহন ও যাতায়াত (Conveyance)</option>
                  <option value="স্টাফ বেতন বা কমিশন">স্টাফ বেতন বা কমিশন (Salary / Commission)</option>
                  <option value="অন্যান্য খরচ">অন্যান্য খরচ (Miscellaneous)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  টাকার পরিমাণ (BDT) *
                </label>
                <input
                  type="number"
                  step="any"
                  required
                  placeholder="যেমন: 500"
                  value={expenseAmount}
                  onChange={(e) => setExpenseAmount(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-rose-500 font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  পরিশোধের অ্যাকাউন্ট
                </label>
                <select
                  value={expenseAccountId}
                  onChange={(e) => setExpenseAccountId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-rose-500"
                >
                  {(cashData?.accounts || []).map((a) => (
                    <option key={a._id} value={a._id}>
                      {a.name} (ব্যালেন্স: ৳ {Number(a.balanceBDT).toLocaleString()})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  খরচের বিবরণ *
                </label>
                <input
                  type="text"
                  required
                  placeholder="যেমন: দুপুরের চা নাস্তা বাবদ"
                  value={expenseDesc}
                  onChange={(e) => setExpenseDesc(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-rose-500 text-xs"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowExpenseModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-border text-xs font-semibold hover:bg-muted transition"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={expenseLoading}
                  className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-sm transition disabled:opacity-50"
                >
                  {expenseLoading ? 'সংরক্ষণ হচ্ছে...' : 'খরচ সংরক্ষণ করুন'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Internal Transfer Modal */}
      {showTransferModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-2xl w-full max-w-md shadow-2xl p-6 relative animate-in fade-in zoom-in-95">
            <button
              onClick={() => setShowTransferModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-1 rounded-lg"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2.5 mb-4">
              <div className="h-9 w-9 rounded-xl bg-blue-100 dark:bg-blue-900/50 text-blue-600 flex items-center justify-center">
                <ArrowRightLeft className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-bold text-lg text-slate-900 dark:text-white">
                  টাকা স্থানান্তর (Internal Transfer)
                </h3>
                <p className="text-xs text-muted-foreground">ড্রয়ার, ভল্ট ও ব্যাংকের মধ্যে ব্যালেন্স স্থানান্তর</p>
              </div>
            </div>

            {transferError && (
              <div className="p-3 mb-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{transferError}</span>
              </div>
            )}
            {transferSuccess && (
              <div className="p-3 mb-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 text-emerald-700 dark:text-emerald-300 text-xs flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{transferSuccess}</span>
              </div>
            )}

            <form onSubmit={handleTransferSubmit} className="space-y-4 text-sm">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  উৎস অ্যাকাউন্ট (From Account) *
                </label>
                <select
                  value={fromAccountId}
                  onChange={(e) => setFromAccountId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {(cashData?.accounts || []).map((a) => (
                    <option key={a._id} value={a._id}>
                      {a.name} (ব্যালেন্স: ৳ {Number(a.balanceBDT).toLocaleString()})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  গন্তব্য অ্যাকাউন্ট (To Account) *
                </label>
                <select
                  value={toAccountId}
                  onChange={(e) => setToAccountId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {(cashData?.accounts || []).map((a) => (
                    <option key={a._id} value={a._id}>
                      {a.name} (ব্যালেন্স: ৳ {Number(a.balanceBDT).toLocaleString()})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  স্থানান্তরের পরিমাণ (BDT) *
                </label>
                <input
                  type="number"
                  step="any"
                  required
                  placeholder="যেমন: 50000"
                  value={transferAmount}
                  onChange={(e) => setTransferAmount(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  নোট বা বিবরণ (ঐচ্ছিক)
                </label>
                <input
                  type="text"
                  placeholder="যেমন: ব্যাংকে নগদ জমা"
                  value={transferNotes}
                  onChange={(e) => setTransferNotes(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-blue-500 text-xs"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowTransferModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-border text-xs font-semibold hover:bg-muted transition"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={transferLoading}
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-sm transition disabled:opacity-50"
                >
                  {transferLoading ? 'স্থানান্তর হচ্ছে...' : 'স্থানান্তর সম্পন্ন করুন'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
