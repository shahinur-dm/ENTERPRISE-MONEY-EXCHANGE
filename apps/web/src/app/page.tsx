'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Boxes,
  Users,
  Briefcase,
  Wallet,
  TrendingUp,
  Receipt,
  Plus,
  RefreshCw,
  Coins,
  CreditCard,
  Printer,
  CalendarCheck,
  CheckCircle2,
  AlertCircle,
  Eye,
  X,
} from 'lucide-react';
import { ApiClient } from '@/lib/api-client';
import { useI18n } from '@/lib/i18n';

interface DashboardData {
  todayRmCollected: string;
  todayRmSold: string;
  currentRmStock: string;
  openingRmStock: string;
  wacRate: string;
  stockValuationBDT: string;

  todayCustomerPayable: string;
  todayBuyerReceivable: string;
  todayPaidBDT: string;
  todayReceivedBDT: string;
  todayCollectionBDT: string;
  todaySalesBDT: string;

  todayGrossProfit: string;
  todayExpenses: string;
  todayNetProfit: string;

  cashBalanceBDT: string;
  bankBalanceBDT: string;
  totalAllCustomerDue: string;
  totalAllBuyerReceivable: string;

  recentCollections: Array<{
    _id: string;
    voucherNo: string;
    customerName: string;
    rmAmount: string;
    rate: string;
    totalBDT: string;
    paidBDT: string;
    dueBDT: string;
    status: string;
    createdAt: string;
  }>;

  recentSales: Array<{
    _id: string;
    voucherNo: string;
    buyerName: string;
    rmAmount: string;
    rate: string;
    totalBDT: string;
    receivedBDT: string;
    dueBDT: string;
    profitBDT: string;
    status: string;
    createdAt: string;
  }>;
}

export default function RmDashboardPage() {
  const { formatNumber } = useI18n();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  // Quick Action Modals
  const [showPayModal, setShowPayModal] = useState(false);
  const [showReceiveModal, setShowReceiveModal] = useState(false);
  const [showAddCustomerModal, setShowAddCustomerModal] = useState(false);
  const [showAddBuyerModal, setShowAddBuyerModal] = useState(false);
  const [printVoucher, setPrintVoucher] = useState<any | null>(null);

  // Modal Form States
  const [parties, setParties] = useState<any[]>([]);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [selectedPartyId, setSelectedPartyId] = useState('');
  const [amountBDT, setAmountBDT] = useState('');
  const [selectedAccountId, setSelectedAccountId] = useState('');
  const [modalNotes, setModalNotes] = useState('');
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [modalLoading, setModalLoading] = useState(false);
  const [modalMsg, setModalMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const res = await ApiClient.request('/rm/dashboard');
      if (res.success && res.data) {
        setData(res.data);
      }
    } catch (err) {
      console.error('Error fetching RM dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchPartiesAndAccounts = async () => {
    try {
      const pRes = await ApiClient.request('/currency/parties');
      if (pRes.success && Array.isArray(pRes.data)) {
        setParties(pRes.data);
      }
      const aRes = await ApiClient.request('/currency/accounts');
      if (aRes.success && Array.isArray(aRes.data)) {
        setAccounts(aRes.data);
        if (aRes.data.length > 0) {
          setSelectedAccountId(aRes.data[0]._id);
        }
      }
    } catch (err) {
      console.error('Error fetching parties/accounts:', err);
    }
  };

  useEffect(() => {
    fetchDashboardData();
    fetchPartiesAndAccounts();
  }, []);

  // Handle Quick Customer Payment
  const handleCustomerPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPartyId || !amountBDT) return;
    setModalLoading(true);
    setModalMsg(null);
    try {
      const res = await ApiClient.request('/rm/customers/payment', {
        method: 'POST',
        body: JSON.stringify({
          partyId: selectedPartyId,
          amountBDT,
          paymentAccountId: selectedAccountId,
          notes: modalNotes,
        }),
      });
      if (res.success) {
        setModalMsg({ type: 'success', text: 'টাকা পরিশোধ সফল হয়েছে!' });
        setTimeout(() => {
          setShowPayModal(false);
          setModalMsg(null);
          setAmountBDT('');
          fetchDashboardData();
          fetchPartiesAndAccounts();
        }, 1200);
      } else {
        setModalMsg({ type: 'error', text: res.message || 'পরিশোধ সম্পন্ন করা যায়নি' });
      }
    } catch (err: any) {
      setModalMsg({ type: 'error', text: err.message || 'Network error' });
    } finally {
      setModalLoading(false);
    }
  };

  // Handle Quick Buyer Receipt
  const handleBuyerReceipt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPartyId || !amountBDT) return;
    setModalLoading(true);
    setModalMsg(null);
    try {
      const res = await ApiClient.request('/rm/buyers/receipt', {
        method: 'POST',
        body: JSON.stringify({
          partyId: selectedPartyId,
          amountBDT,
          receiptAccountId: selectedAccountId,
          notes: modalNotes,
        }),
      });
      if (res.success) {
        setModalMsg({ type: 'success', text: 'টাকা গ্রহণ সফল হয়েছে!' });
        setTimeout(() => {
          setShowReceiveModal(false);
          setModalMsg(null);
          setAmountBDT('');
          fetchDashboardData();
          fetchPartiesAndAccounts();
        }, 1200);
      } else {
        setModalMsg({ type: 'error', text: res.message || 'টাকা গ্রহণ সম্পন্ন করা যায়নি' });
      }
    } catch (err: any) {
      setModalMsg({ type: 'error', text: err.message || 'Network error' });
    } finally {
      setModalLoading(false);
    }
  };

  // Handle Quick Add Customer
  const handleAddCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setModalLoading(true);
    setModalMsg(null);
    try {
      const res = await ApiClient.request('/currency/parties', {
        method: 'POST',
        body: JSON.stringify({
          name: newName.trim(),
          phone: newPhone.trim() || '+880 1700-000000',
          partyType: 'CUSTOMER',
        }),
      });
      if (res.success) {
        setModalMsg({ type: 'success', text: 'নতুন গ্রাহক যোগ করা হয়েছে!' });
        setTimeout(() => {
          setShowAddCustomerModal(false);
          setModalMsg(null);
          setNewName('');
          setNewPhone('');
          fetchPartiesAndAccounts();
        }, 1200);
      } else {
        setModalMsg({ type: 'error', text: res.message || 'গ্রাহক যোগ করা যায়নি' });
      }
    } catch (err: any) {
      setModalMsg({ type: 'error', text: err.message || 'Error occurred' });
    } finally {
      setModalLoading(false);
    }
  };

  // Handle Quick Add Buyer
  const handleAddBuyer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setModalLoading(true);
    setModalMsg(null);
    try {
      const res = await ApiClient.request('/currency/parties', {
        method: 'POST',
        body: JSON.stringify({
          name: newName.trim(),
          phone: newPhone.trim() || '+880 1800-000000',
          partyType: 'DEALER',
        }),
      });
      if (res.success) {
        setModalMsg({ type: 'success', text: 'নতুন ক্রেতা যোগ করা হয়েছে!' });
        setTimeout(() => {
          setShowAddBuyerModal(false);
          setModalMsg(null);
          setNewName('');
          setNewPhone('');
          fetchPartiesAndAccounts();
        }, 1200);
      } else {
        setModalMsg({ type: 'error', text: res.message || 'ক্রেতা যোগ করা যায়নি' });
      }
    } catch (err: any) {
      setModalMsg({ type: 'error', text: err.message || 'Error occurred' });
    } finally {
      setModalLoading(false);
    }
  };

  const selectedParty = parties.find((p) => p._id === selectedPartyId);
  const selectedPartyBal = selectedParty ? parseFloat(selectedParty.currentBalanceBDT || '0') : 0;
  const selectedPartyDue = Math.abs(selectedPartyBal);

  return (
    <div className="space-y-6 pb-12">
      {/* Top Welcome & Refresh Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center space-x-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              মালয়েশিয়ান রিঙ্গিত (RM) ব্যবসায়িক ড্যাশবোর্ড
            </h1>
          </div>
          <p className="text-xs text-slate-500 font-medium mt-1">
            সহজ RM সংগ্রহ, বিক্রয়, গ্রাহক বাকি, ক্রেতা পাওনা এবং নগদ টাকার লাইভ হিসাব।
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={fetchDashboardData}
            disabled={loading}
            className="flex items-center space-x-1.5 px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-blue-600' : ''}`} />
            <span>হিসাব রিফ্রেশ</span>
          </button>
          <Link
            href="/rm/today"
            className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm shadow-blue-500/20 transition-all"
          >
            <CalendarCheck className="w-3.5 h-3.5" />
            <span>আজকের সম্পূর্ণ হিসাব</span>
          </Link>
        </div>
      </div>

      {/* Prominent Quick Actions Bar (Minimal Clicks for Business Owner) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <Link
          href="/rm/collection"
          className="flex flex-col items-center justify-center p-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-md shadow-emerald-600/20 transition-all text-center group cursor-pointer"
        >
          <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center mb-1.5 group-hover:scale-110 transition-transform">
            <ArrowDownLeft className="w-5 h-5 text-white" />
          </div>
          <span className="text-xs sm:text-sm font-extrabold">+ RM সংগ্রহ করুন</span>
          <span className="text-[10px] text-emerald-100 font-normal">গ্রাহকের কাছ থেকে</span>
        </Link>

        <Link
          href="/rm/sales"
          className="flex flex-col items-center justify-center p-3.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold shadow-md shadow-blue-600/20 transition-all text-center group cursor-pointer"
        >
          <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center mb-1.5 group-hover:scale-110 transition-transform">
            <ArrowUpRight className="w-5 h-5 text-white" />
          </div>
          <span className="text-xs sm:text-sm font-extrabold">+ RM বিক্রি করুন</span>
          <span className="text-[10px] text-blue-100 font-normal">ক্রেতা বা ডিলারের নিকট</span>
        </Link>

        <button
          onClick={() => {
            setSelectedPartyId('');
            setAmountBDT('');
            setModalMsg(null);
            setShowPayModal(true);
          }}
          className="flex flex-col items-center justify-center p-3.5 rounded-2xl bg-white border border-rose-200 hover:bg-rose-50 text-rose-700 font-bold shadow-xs transition-all text-center group cursor-pointer"
        >
          <div className="w-9 h-9 rounded-xl bg-rose-100 flex items-center justify-center mb-1.5 group-hover:scale-110 transition-transform">
            <ArrowDownLeft className="w-5 h-5 text-rose-600" />
          </div>
          <span className="text-xs sm:text-sm font-extrabold text-slate-900">টাকা পরিশোধ</span>
          <span className="text-[10px] text-rose-600 font-semibold">গ্রাহকের বকেয়া প্রদান</span>
        </button>

        <button
          onClick={() => {
            setSelectedPartyId('');
            setAmountBDT('');
            setModalMsg(null);
            setShowReceiveModal(true);
          }}
          className="flex flex-col items-center justify-center p-3.5 rounded-2xl bg-white border border-emerald-200 hover:bg-emerald-50 text-emerald-700 font-bold shadow-xs transition-all text-center group cursor-pointer"
        >
          <div className="w-9 h-9 rounded-xl bg-emerald-100 flex items-center justify-center mb-1.5 group-hover:scale-110 transition-transform">
            <ArrowUpRight className="w-5 h-5 text-emerald-600" />
          </div>
          <span className="text-xs sm:text-sm font-extrabold text-slate-900">টাকা গ্রহণ</span>
          <span className="text-[10px] text-emerald-600 font-semibold">ক্রেতার পাওনা আদায়</span>
        </button>

        <button
          onClick={() => {
            setNewName('');
            setNewPhone('');
            setModalMsg(null);
            setShowAddCustomerModal(true);
          }}
          className="flex flex-col items-center justify-center p-3.5 rounded-2xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold shadow-xs transition-all text-center group cursor-pointer"
        >
          <div className="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center mb-1.5 group-hover:scale-110 transition-transform">
            <Users className="w-5 h-5 text-slate-700" />
          </div>
          <span className="text-xs sm:text-sm font-extrabold text-slate-900">+ গ্রাহক যোগ</span>
          <span className="text-[10px] text-slate-500 font-normal">নতুন গ্রাহক রেজিস্টার</span>
        </button>

        <button
          onClick={() => {
            setNewName('');
            setNewPhone('');
            setModalMsg(null);
            setShowAddBuyerModal(true);
          }}
          className="flex flex-col items-center justify-center p-3.5 rounded-2xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold shadow-xs transition-all text-center group cursor-pointer"
        >
          <div className="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center mb-1.5 group-hover:scale-110 transition-transform">
            <Briefcase className="w-5 h-5 text-slate-700" />
          </div>
          <span className="text-xs sm:text-sm font-extrabold text-slate-900">+ ক্রেতা যোগ</span>
          <span className="text-[10px] text-slate-500 font-normal">নতুন ক্রেতা রেজিস্টার</span>
        </button>
      </div>

      {/* 10 Master Summary Cards (Large Readable Numbers in Bangla) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* 1. আজ RM সংগ্রহ */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
            <span>আজ RM সংগ্রহ</span>
            <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
              RM
            </div>
          </div>
          <div className="mt-3 flex items-baseline space-x-1.5">
            <span className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              {formatNumber(parseFloat(data?.todayRmCollected || '0').toLocaleString())}
            </span>
            <span className="text-xs font-bold text-slate-500 font-mono">RM</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            মূল্য: ৳ {formatNumber(parseFloat(data?.todayCollectionBDT || '0').toLocaleString())} টাকা
          </p>
        </div>

        {/* 2. আজ RM বিক্রি */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
            <span>আজ RM বিক্রি</span>
            <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
              RM
            </div>
          </div>
          <div className="mt-3 flex items-baseline space-x-1.5">
            <span className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              {formatNumber(parseFloat(data?.todayRmSold || '0').toLocaleString())}
            </span>
            <span className="text-xs font-bold text-slate-500 font-mono">RM</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            বিক্রয়মূল্য: ৳ {formatNumber(parseFloat(data?.todaySalesBDT || '0').toLocaleString())} টাকা
          </p>
        </div>

        {/* 3. বর্তমানে হাতে RM */}
        <div className="bg-gradient-to-br from-blue-700 to-indigo-800 p-5 rounded-2xl text-white shadow-md shadow-blue-700/20 relative overflow-hidden">
          <div className="flex items-center justify-between text-xs font-bold text-blue-200 uppercase tracking-wider">
            <span>বর্তমানে হাতে RM</span>
            <Boxes className="w-5 h-5 text-blue-300" />
          </div>
          <div className="mt-3 flex items-baseline space-x-1.5">
            <span className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              {formatNumber(parseFloat(data?.currentRmStock || '0').toLocaleString())}
            </span>
            <span className="text-xs font-bold text-blue-200 font-mono">RM</span>
          </div>
          <p className="text-[11px] text-blue-200 mt-1">
            গড় ক্রয়মূল্য দর: ৳ {formatNumber(parseFloat(data?.wacRate || '0').toFixed(2))} BDT
          </p>
        </div>

        {/* 4. আজ গ্রাহকদের দিতে হবে */}
        <div className="bg-white p-5 rounded-2xl border border-rose-200 bg-rose-50/20 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-rose-700 uppercase tracking-wider">
            <span>আজ গ্রাহকদের দিতে হবে</span>
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-rose-100 text-rose-700">বাকি</span>
          </div>
          <div className="mt-3 flex items-baseline space-x-1">
            <span className="text-xs font-bold text-rose-600">৳</span>
            <span className="text-2xl sm:text-3xl font-black text-rose-600 tracking-tight">
              {formatNumber(parseFloat(data?.todayCustomerPayable || '0').toLocaleString())}
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            মোট বকেয়া পাওনা: ৳ {formatNumber(parseFloat(data?.totalAllCustomerDue || '0').toLocaleString())}
          </p>
        </div>

        {/* 5. আজ ক্রেতাদের কাছ থেকে পাব */}
        <div className="bg-white p-5 rounded-2xl border border-emerald-200 bg-emerald-50/20 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-emerald-700 uppercase tracking-wider">
            <span>আজ ক্রেতাদের কাছে পাব</span>
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-emerald-100 text-emerald-700">পাওনা</span>
          </div>
          <div className="mt-3 flex items-baseline space-x-1">
            <span className="text-xs font-bold text-emerald-600">৳</span>
            <span className="text-2xl sm:text-3xl font-black text-emerald-600 tracking-tight">
              {formatNumber(parseFloat(data?.todayBuyerReceivable || '0').toLocaleString())}
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            মোট পাওনা টাকা: ৳ {formatNumber(parseFloat(data?.totalAllBuyerReceivable || '0').toLocaleString())}
          </p>
        </div>

        {/* 6. আজ কত টাকা দিয়েছি */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
            <span>আজ কত টাকা দিয়েছি</span>
            <ArrowDownLeft className="w-4 h-4 text-slate-400" />
          </div>
          <div className="mt-3 flex items-baseline space-x-1">
            <span className="text-xs font-bold text-slate-500">৳</span>
            <span className="text-2xl font-extrabold text-slate-900 tracking-tight">
              {formatNumber(parseFloat(data?.todayPaidBDT || '0').toLocaleString())}
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">গ্রাহকদের পরিশোধিত টাকা</p>
        </div>

        {/* 7. আজ কত টাকা পেয়েছি */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
            <span>আজ কত টাকা পেয়েছি</span>
            <ArrowUpRight className="w-4 h-4 text-slate-400" />
          </div>
          <div className="mt-3 flex items-baseline space-x-1">
            <span className="text-xs font-bold text-slate-500">৳</span>
            <span className="text-2xl font-extrabold text-slate-900 tracking-tight">
              {formatNumber(parseFloat(data?.todayReceivedBDT || '0').toLocaleString())}
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">ক্রেতাদের থেকে আদায়কৃত টাকা</p>
        </div>

        {/* 8. আজকের লাভ */}
        <div className="bg-white p-5 rounded-2xl border border-emerald-300 bg-emerald-50/30 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-emerald-800 uppercase tracking-wider">
            <span>আজকের নিট লাভ</span>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-3 flex items-baseline space-x-1">
            <span className="text-xs font-bold text-emerald-700">৳</span>
            <span className="text-2xl font-black text-emerald-700 tracking-tight">
              {formatNumber(parseFloat(data?.todayNetProfit || '0').toLocaleString())}
            </span>
          </div>
          <p className="text-[11px] text-emerald-800 mt-1">
            মোট লাভ: ৳ {formatNumber(parseFloat(data?.todayGrossProfit || '0').toLocaleString())}
          </p>
        </div>

        {/* 9. আজকের খরচ */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
            <span>আজকের খরচ</span>
            <CreditCard className="w-4 h-4 text-slate-400" />
          </div>
          <div className="mt-3 flex items-baseline space-x-1">
            <span className="text-xs font-bold text-slate-500">৳</span>
            <span className="text-2xl font-extrabold text-slate-900 tracking-tight">
              {formatNumber(parseFloat(data?.todayExpenses || '0').toLocaleString())}
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">দোকান/অফিস ও অন্যান্য খরচ</p>
        </div>

        {/* 10. হাতে নগদ টাকা */}
        <div className="bg-white p-5 rounded-2xl border border-blue-200 bg-blue-50/20 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-blue-700 uppercase tracking-wider">
            <span>হাতে নগদ টাকা (Cash)</span>
            <Wallet className="w-4 h-4 text-blue-600" />
          </div>
          <div className="mt-3 flex items-baseline space-x-1">
            <span className="text-xs font-bold text-blue-700">৳</span>
            <span className="text-2xl font-black text-blue-700 tracking-tight">
              {formatNumber(parseFloat(data?.cashBalanceBDT || '0').toLocaleString())}
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            ব্যাংক স্থিতি: ৳ {formatNumber(parseFloat(data?.bankBalanceBDT || '0').toLocaleString())}
          </p>
        </div>
      </div>

      {/* RM Stock Formula Card (Opening + Collection - Sales = Current Stock) */}
      <div className="bg-slate-900 text-white p-6 rounded-2xl border border-slate-800 shadow-md">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-4 border-b border-slate-800">
          <div>
            <div className="flex items-center space-x-2">
              <Boxes className="w-5 h-5 text-blue-400" />
              <h2 className="text-base font-bold text-white">RM মজুত হিসাব ও ফর্মুলা (Stock Balance)</h2>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              শুরুর RM + আজকের সংগ্রহ - আজকের বিক্রি = বর্তমানে মোট হাতে RM
            </p>
          </div>

          <Link
            href="/rm/stock"
            className="text-xs font-bold text-blue-400 hover:text-blue-300 flex items-center space-x-1"
          >
            <span>মজুত রেজিস্টার দেখুন</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 text-center">
          <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700/60">
            <span className="text-[11px] text-slate-400 block font-semibold">শুরুর RM (Opening)</span>
            <span className="text-lg sm:text-xl font-black text-white mt-1 block font-mono">
              {formatNumber(parseFloat(data?.openingRmStock || '0').toLocaleString())} RM
            </span>
          </div>

          <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-800/50">
            <span className="text-[11px] text-emerald-300 block font-semibold">+ আজ সংগ্রহ (Collection)</span>
            <span className="text-lg sm:text-xl font-black text-emerald-400 mt-1 block font-mono">
              +{formatNumber(parseFloat(data?.todayRmCollected || '0').toLocaleString())} RM
            </span>
          </div>

          <div className="p-3 rounded-xl bg-blue-950/60 border border-blue-800/50">
            <span className="text-[11px] text-blue-300 block font-semibold">- আজ বিক্রি (Sales)</span>
            <span className="text-lg sm:text-xl font-black text-blue-400 mt-1 block font-mono">
              -{formatNumber(parseFloat(data?.todayRmSold || '0').toLocaleString())} RM
            </span>
          </div>

          <div className="p-3 rounded-xl bg-indigo-900/80 border border-indigo-700">
            <span className="text-[11px] text-indigo-200 block font-bold">= হাতে বর্তমান RM (Stock)</span>
            <span className="text-lg sm:text-xl font-black text-indigo-300 mt-1 block font-mono">
              {formatNumber(parseFloat(data?.currentRmStock || '0').toLocaleString())} RM
            </span>
          </div>
        </div>
      </div>

      {/* Two Column Section: Recent RM Collections & Recent RM Sales */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Collections */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                <ArrowDownLeft className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-extrabold text-sm text-slate-900">সাম্প্রতিক RM সংগ্রহ (Recent Collections)</h3>
                <span className="text-[11px] text-slate-500 font-medium">গ্রাহকদের থেকে সংগৃহীত ভাউচার</span>
              </div>
            </div>
            <Link
              href="/rm/collection"
              className="text-xs font-bold text-emerald-700 hover:text-emerald-800 flex items-center space-x-1"
            >
              <span>+ নতুন সংগ্রহ</span>
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-400 text-[10px] uppercase font-bold tracking-wider">
                  <th className="pb-2 font-semibold">ভাউচার / গ্রাহক</th>
                  <th className="pb-2 font-semibold text-right">RM পরিমাণ</th>
                  <th className="pb-2 font-semibold text-right">দর (রেট)</th>
                  <th className="pb-2 font-semibold text-right">মোট টাকা</th>
                  <th className="pb-2 font-semibold text-right">বাকি</th>
                  <th className="pb-2 text-center">রসিদ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data?.recentCollections && data.recentCollections.length > 0 ? (
                  data.recentCollections.map((c) => (
                    <tr key={c._id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-2.5">
                        <span className="font-bold text-slate-900 block">{c.customerName}</span>
                        <span className="text-[10px] text-slate-400 font-mono">{c.voucherNo}</span>
                      </td>
                      <td className="py-2.5 text-right font-mono font-bold text-emerald-700">
                        {formatNumber(parseFloat(c.rmAmount).toLocaleString())} RM
                      </td>
                      <td className="py-2.5 text-right font-mono text-slate-700">
                        ৳{formatNumber(parseFloat(c.rate).toFixed(2))}
                      </td>
                      <td className="py-2.5 text-right font-mono font-bold text-slate-900">
                        ৳{formatNumber(parseFloat(c.totalBDT).toLocaleString())}
                      </td>
                      <td className="py-2.5 text-right font-mono">
                        {parseFloat(c.dueBDT) > 0 ? (
                          <span className="text-rose-600 font-bold">
                            ৳{formatNumber(parseFloat(c.dueBDT).toLocaleString())}
                          </span>
                        ) : (
                          <span className="text-emerald-600 font-semibold text-[10px] px-1.5 py-0.5 rounded bg-emerald-50">
                            পরিশোধিত
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 text-center">
                        <button
                          onClick={() => setPrintVoucher({ type: 'COLLECTION', ...c })}
                          className="p-1 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50"
                          title="ভাউচার প্রিন্ট করুন"
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-slate-400 text-xs">
                      আজ এখনও কোনো RM সংগ্রহ করা হয়নি
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Sales */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
                <ArrowUpRight className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-extrabold text-sm text-slate-900">সাম্প্রতিক RM বিক্রি (Recent Sales)</h3>
                <span className="text-[11px] text-slate-500 font-medium">ক্রেতা ও ডিলারদের কাছে বিক্রি</span>
              </div>
            </div>
            <Link
              href="/rm/sales"
              className="text-xs font-bold text-blue-700 hover:text-blue-800 flex items-center space-x-1"
            >
              <span>+ নতুন বিক্রি</span>
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-400 text-[10px] uppercase font-bold tracking-wider">
                  <th className="pb-2 font-semibold">ভাউচার / ক্রেতা</th>
                  <th className="pb-2 font-semibold text-right">RM পরিমাণ</th>
                  <th className="pb-2 font-semibold text-right">বিক্রি রেট</th>
                  <th className="pb-2 font-semibold text-right">বিক্রিমূল্য</th>
                  <th className="pb-2 font-semibold text-right">লাভ</th>
                  <th className="pb-2 text-center">রসিদ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data?.recentSales && data.recentSales.length > 0 ? (
                  data.recentSales.map((s) => (
                    <tr key={s._id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-2.5">
                        <span className="font-bold text-slate-900 block">{s.buyerName}</span>
                        <span className="text-[10px] text-slate-400 font-mono">{s.voucherNo}</span>
                      </td>
                      <td className="py-2.5 text-right font-mono font-bold text-blue-700">
                        {formatNumber(parseFloat(s.rmAmount).toLocaleString())} RM
                      </td>
                      <td className="py-2.5 text-right font-mono text-slate-700">
                        ৳{formatNumber(parseFloat(s.rate).toFixed(2))}
                      </td>
                      <td className="py-2.5 text-right font-mono font-bold text-slate-900">
                        ৳{formatNumber(parseFloat(s.totalBDT).toLocaleString())}
                      </td>
                      <td className="py-2.5 text-right font-mono font-bold text-emerald-600">
                        +৳{formatNumber(parseFloat(s.profitBDT).toLocaleString())}
                      </td>
                      <td className="py-2.5 text-center">
                        <button
                          onClick={() => setPrintVoucher({ type: 'SALE', ...s })}
                          className="p-1 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50"
                          title="ভাউচার প্রিন্ট করুন"
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-slate-400 text-xs">
                      আজ এখনও কোনো RM বিক্রি করা হয়নি
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* QUICK MODAL 1: টাকা পরিশোধ করুন (CUSTOMER PAYMENT) */}
      {showPayModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center font-bold">
                  <ArrowDownLeft className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-slate-900 text-base">গ্রাহককে টাকা পরিশোধ</h3>
              </div>
              <button
                onClick={() => setShowPayModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {modalMsg && (
              <div
                className={`my-3 p-3 rounded-xl text-xs font-semibold flex items-center space-x-2 ${
                  modalMsg.type === 'success' ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'
                }`}
              >
                {modalMsg.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                <span>{modalMsg.text}</span>
              </div>
            )}

            <form onSubmit={handleCustomerPayment} className="space-y-4 pt-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">গ্রাহক নির্বাচন করুন</label>
                <select
                  required
                  value={selectedPartyId}
                  onChange={(e) => setSelectedPartyId(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-800 outline-none focus:border-blue-500 bg-white"
                >
                  <option value="">-- গ্রাহক সিলেক্ট করুন --</option>
                  {parties
                    .filter((p) => p.partyType === 'CUSTOMER')
                    .map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.name} ({p.phone}) - বকেয়া: ৳{Math.abs(parseFloat(p.currentBalanceBDT || '0')).toLocaleString()}
                      </option>
                    ))}
                </select>
              </div>

              {selectedParty && (
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-500">বর্তমানে গ্রাহকের পাওনা বকেয়া:</span>
                    <span className="font-bold text-rose-600 font-mono">
                      ৳{selectedPartyDue.toLocaleString()} BDT
                    </span>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">কত টাকা দিচ্ছেন (BDT Amount)</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  placeholder="যেমন: 100000"
                  value={amountBDT}
                  onChange={(e) => setAmountBDT(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 text-sm font-mono font-bold text-slate-900 outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">কোন হিসাব থেকে টাকা দিচ্ছেন</label>
                <select
                  value={selectedAccountId}
                  onChange={(e) => setSelectedAccountId(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-800 outline-none focus:border-blue-500 bg-white"
                >
                  {accounts.map((a) => (
                    <option key={a._id} value={a._id}>
                      {a.accountName} (স্থিতি: ৳{parseFloat(a.balanceBDT || '0').toLocaleString()})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">মন্তব্য (ঐচ্ছিক)</label>
                <input
                  type="text"
                  placeholder="নোট বা বিবরণ..."
                  value={modalNotes}
                  onChange={(e) => setModalNotes(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 text-xs text-slate-800 outline-none focus:border-blue-500"
                />
              </div>

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowPayModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={modalLoading}
                  className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-md shadow-rose-600/20"
                >
                  {modalLoading ? 'সংরক্ষণ হচ্ছে...' : 'টাকা পরিশোধ নিশ্চিত করুন'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* QUICK MODAL 2: টাকা গ্রহণ করুন (BUYER RECEIPT) */}
      {showReceiveModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center font-bold">
                  <ArrowUpRight className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-slate-900 text-base">ক্রেতার কাছ থেকে টাকা গ্রহণ</h3>
              </div>
              <button
                onClick={() => setShowReceiveModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {modalMsg && (
              <div
                className={`my-3 p-3 rounded-xl text-xs font-semibold flex items-center space-x-2 ${
                  modalMsg.type === 'success' ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'
                }`}
              >
                {modalMsg.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                <span>{modalMsg.text}</span>
              </div>
            )}

            <form onSubmit={handleBuyerReceipt} className="space-y-4 pt-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">ক্রেতা নির্বাচন করুন</label>
                <select
                  required
                  value={selectedPartyId}
                  onChange={(e) => setSelectedPartyId(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-800 outline-none focus:border-blue-500 bg-white"
                >
                  <option value="">-- ক্রেতা সিলেক্ট করুন --</option>
                  {parties
                    .filter((p) => p.partyType === 'DEALER' || p.partyType === 'BUYER' || p.partyType === 'SUPPLIER')
                    .map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.name} ({p.phone}) - পাওনা: ৳{Math.max(0, parseFloat(p.currentBalanceBDT || '0')).toLocaleString()}
                      </option>
                    ))}
                </select>
              </div>

              {selectedParty && (
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-500">ক্রেতার কাছে মোট পাওনা:</span>
                    <span className="font-bold text-emerald-600 font-mono">
                      ৳{Math.max(0, selectedPartyBal).toLocaleString()} BDT
                    </span>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">কত টাকা গ্রহণ করছেন (BDT Amount)</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  placeholder="যেমন: 150000"
                  value={amountBDT}
                  onChange={(e) => setAmountBDT(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 text-sm font-mono font-bold text-slate-900 outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">কোন হিসাবে টাকা জমা হবে</label>
                <select
                  value={selectedAccountId}
                  onChange={(e) => setSelectedAccountId(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-800 outline-none focus:border-blue-500 bg-white"
                >
                  {accounts.map((a) => (
                    <option key={a._id} value={a._id}>
                      {a.accountName} (স্থিতি: ৳{parseFloat(a.balanceBDT || '0').toLocaleString()})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">মন্তব্য (ঐচ্ছিক)</label>
                <input
                  type="text"
                  placeholder="নোট বা বিবরণ..."
                  value={modalNotes}
                  onChange={(e) => setModalNotes(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 text-xs text-slate-800 outline-none focus:border-blue-500"
                />
              </div>

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowReceiveModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={modalLoading}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-600/20"
                >
                  {modalLoading ? 'সংরক্ষণ হচ্ছে...' : 'টাকা গ্রহণ নিশ্চিত করুন'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* QUICK MODAL 3: নতুন গ্রাহক যোগ করুন */}
      {showAddCustomerModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-base">+ নতুন গ্রাহক যোগ</h3>
              <button
                onClick={() => setShowAddCustomerModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {modalMsg && (
              <div
                className={`my-3 p-3 rounded-xl text-xs font-semibold flex items-center space-x-2 ${
                  modalMsg.type === 'success' ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{modalMsg.text}</span>
              </div>
            )}

            <form onSubmit={handleAddCustomer} className="space-y-4 pt-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">গ্রাহকের নাম</label>
                <input
                  type="text"
                  required
                  placeholder="যেমন: রহিম আহমেদ"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-900 outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">মোবাইল নম্বর</label>
                <input
                  type="text"
                  placeholder="+880 1711-000000"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 text-xs text-slate-800 outline-none focus:border-blue-500 font-mono"
                />
              </div>

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowAddCustomerModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={modalLoading}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
                >
                  সংরক্ষণ করুন
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* QUICK MODAL 4: নতুন ক্রেতা যোগ করুন */}
      {showAddBuyerModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-base">+ নতুন ক্রেতা / ডিলার যোগ</h3>
              <button
                onClick={() => setShowAddBuyerModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {modalMsg && (
              <div
                className={`my-3 p-3 rounded-xl text-xs font-semibold flex items-center space-x-2 ${
                  modalMsg.type === 'success' ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{modalMsg.text}</span>
              </div>
            )}

            <form onSubmit={handleAddBuyer} className="space-y-4 pt-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">ক্রেতার নাম / প্রতিষ্ঠান</label>
                <input
                  type="text"
                  required
                  placeholder="যেমন: করিম ট্রেডার্স বা এক্সচেঞ্জ"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-900 outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">মোবাইল নম্বর</label>
                <input
                  type="text"
                  placeholder="+880 1819-000000"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 text-xs text-slate-800 outline-none focus:border-blue-500 font-mono"
                />
              </div>

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowAddBuyerModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={modalLoading}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
                >
                  সংরক্ষণ করুন
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PRINT VOUCHER MODAL */}
      {printVoucher && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-200 space-y-4 print:p-0">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                {printVoucher.type === 'COLLECTION' ? 'RM সংগ্রহ ভাউচার' : 'RM বিক্রয় ভাউচার'}
              </span>
              <button
                onClick={() => setPrintVoucher(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 print:hidden"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="border border-slate-200 rounded-2xl p-5 space-y-3 font-mono text-xs bg-slate-50/50">
              <div className="text-center pb-2 border-b border-slate-200">
                <h4 className="text-base font-black text-slate-900">দাওয়াত মানি এক্সচেঞ্জ</h4>
                <p className="text-[10px] text-slate-500">RM ট্রেডিং ও কারেন্সি ম্যানেজমেন্ট</p>
              </div>

              <div className="flex justify-between">
                <span className="text-slate-500">ভাউচার নম্বর:</span>
                <span className="font-bold text-slate-900">{printVoucher.voucherNo}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">
                  {printVoucher.type === 'COLLECTION' ? 'গ্রাহকের নাম:' : 'ক্রেতার নাম:'}
                </span>
                <span className="font-bold text-slate-900">
                  {printVoucher.customerName || printVoucher.buyerName}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">RM পরিমাণ:</span>
                <span className="font-bold text-blue-700">{formatNumber(printVoucher.rmAmount)} RM</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">দর / রেট:</span>
                <span className="font-bold text-slate-900">৳ {formatNumber(printVoucher.rate)} BDT</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 font-bold text-sm">
                <span>মোট টাকা:</span>
                <span className="text-slate-900">৳ {formatNumber(printVoucher.totalBDT)}</span>
              </div>
              <div className="flex justify-between text-emerald-700 font-semibold">
                <span>{printVoucher.type === 'COLLECTION' ? 'প্রদত্ত টাকা:' : 'প্রাপ্ত টাকা:'}</span>
                <span>৳ {formatNumber(printVoucher.paidBDT || printVoucher.receivedBDT || '0')}</span>
              </div>
              {parseFloat(printVoucher.dueBDT || '0') > 0 && (
                <div className="flex justify-between text-rose-600 font-bold border-t border-slate-200 pt-1">
                  <span>অবশিষ্ট বাকি:</span>
                  <span>৳ {formatNumber(printVoucher.dueBDT)}</span>
                </div>
              )}
            </div>

            <div className="flex justify-end space-x-2 pt-2 print:hidden">
              <button
                onClick={() => setPrintVoucher(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600"
              >
                বন্ধ করুন
              </button>
              <button
                onClick={() => window.print()}
                className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center space-x-1.5 shadow-md shadow-blue-500/20"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>প্রিন্ট করুন</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
