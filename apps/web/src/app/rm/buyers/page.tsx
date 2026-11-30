'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Briefcase,
  Search,
  Plus,
  ArrowUpRight,
  Phone,
  FileText,
  Calendar,
  X,
  CheckCircle2,
  AlertCircle,
  Eye,
  RefreshCw,
} from 'lucide-react';
import { ApiClient } from '@/lib/api-client';
import { useI18n } from '@/lib/i18n';

interface BuyerItem {
  _id: string;
  partyNo: string;
  name: string;
  phone: string;
  address?: string;
  todayRmPurchased: string;
  todaySalesValueBDT: string;
  todayReceivedBDT: string;
  todayDueBDT: string;
  totalDueBDT: string;
}

export default function BuyersPage() {
  const { formatNumber } = useI18n();
  const [buyers, setBuyers] = useState<BuyerItem[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  // Modals & Profile
  const [showAddModal, setShowAddModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newAddress, setNewAddress] = useState('');
  const [modalLoading, setModalLoading] = useState(false);
  const [modalMsg, setModalMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Buyer Profile & Ledger Drawer
  const [activeBuyer, setActiveBuyer] = useState<BuyerItem | null>(null);
  const [ledgerData, setLedgerData] = useState<any | null>(null);
  const [ledgerLoading, setLedgerLoading] = useState(false);

  // Receipt Modal
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [receiptAmount, setReceiptAmount] = useState('');
  const [accounts, setAccounts] = useState<any[]>([]);
  const [receiptAccountId, setReceiptAccountId] = useState('');
  const [receiptNotes, setReceiptNotes] = useState('');

  const fetchBuyers = async () => {
    try {
      setLoading(true);
      const query = search ? `?search=${encodeURIComponent(search)}` : '';
      const res = await ApiClient.request(`/rm/buyers${query}`);
      if (res.success && Array.isArray(res.data)) {
        setBuyers(res.data);
      }
    } catch (err) {
      console.error('Error fetching buyers:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchAccounts = async () => {
    try {
      const res = await ApiClient.request('/currency/accounts');
      if (res.success && Array.isArray(res.data)) {
        setAccounts(res.data);
        if (res.data.length > 0) setReceiptAccountId(res.data[0]._id);
      }
    } catch (err) {
      console.error('Error fetching accounts:', err);
    }
  };

  useEffect(() => {
    fetchBuyers();
    fetchAccounts();
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchBuyers();
  };

  const openBuyerProfile = async (buyer: BuyerItem) => {
    setActiveBuyer(buyer);
    setLedgerLoading(true);
    try {
      const res = await ApiClient.request(`/rm/buyers/${buyer._id}/ledger`);
      if (res.success && res.data) {
        setLedgerData(res.data);
      }
    } catch (err) {
      console.error('Error loading ledger:', err);
    } finally {
      setLedgerLoading(false);
    }
  };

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
          address: newAddress.trim(),
          partyType: 'DEALER',
        }),
      });
      if (res.success) {
        setModalMsg({ type: 'success', text: 'নতুন ক্রেতা যোগ করা হয়েছে!' });
        setTimeout(() => {
          setShowAddModal(false);
          setModalMsg(null);
          setNewName('');
          setNewPhone('');
          setNewAddress('');
          fetchBuyers();
        }, 1000);
      } else {
        setModalMsg({ type: 'error', text: res.message || 'ক্রেতা যোগ করা যায়নি' });
      }
    } catch (err: any) {
      setModalMsg({ type: 'error', text: err.message || 'Error occurred' });
    } finally {
      setModalLoading(false);
    }
  };

  const handleMakeReceipt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBuyer || !receiptAmount) return;
    setModalLoading(true);
    setModalMsg(null);
    try {
      const res = await ApiClient.request('/rm/buyers/receipt', {
        method: 'POST',
        body: JSON.stringify({
          partyId: activeBuyer._id,
          amountBDT: receiptAmount,
          receiptAccountId,
          notes: receiptNotes,
        }),
      });
      if (res.success) {
        setModalMsg({ type: 'success', text: 'টাকা গ্রহণ সফল হয়েছে!' });
        setTimeout(() => {
          setShowReceiptModal(false);
          setModalMsg(null);
          setReceiptAmount('');
          setReceiptNotes('');
          fetchBuyers();
          openBuyerProfile(activeBuyer);
        }, 1000);
      } else {
        setModalMsg({ type: 'error', text: res.message || 'টাকা গ্রহণ ব্যর্থ হয়েছে' });
      }
    } catch (err: any) {
      setModalMsg({ type: 'error', text: err.message || 'Network error' });
    } finally {
      setModalLoading(false);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold">
              <Briefcase className="w-5 h-5" />
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              ক্রেতা ও ডিলার তালিকা (Buyers & Receivables)
            </h1>
          </div>
          <p className="text-xs text-slate-500 font-medium mt-1">
            যাদের কাছে RM বিক্রি করা হয় তাদের হিসাব, বিক্রয়মূল্য, প্রাপ্ত টাকা ও বকেয়া পাওনার হিসাব।
          </p>
        </div>

        <button
          onClick={() => {
            setNewName('');
            setNewPhone('');
            setNewAddress('');
            setModalMsg(null);
            setShowAddModal(true);
          }}
          className="flex items-center space-x-1.5 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-500/20"
        >
          <Plus className="w-4 h-4" />
          <span>+ নতুন ক্রেতা যোগ করুন</span>
        </button>
      </div>

      {/* Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
        <form onSubmit={handleSearch} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
            <input
              type="text"
              placeholder="ক্রেতার নাম বা মোবাইল নম্বর দিয়ে খুঁজুন..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-900 outline-none focus:border-blue-500"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs"
          >
            অনুসন্ধান
          </button>
        </form>
      </div>

      {/* Buyers Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-500 text-[11px] uppercase font-bold tracking-wider">
                <th className="py-3 px-4 font-semibold">ক্রেতার নাম</th>
                <th className="py-3 px-4 font-semibold">মোবাইল নম্বর</th>
                <th className="py-3 px-4 font-semibold text-right">আজ RM কিনেছেন</th>
                <th className="py-3 px-4 font-semibold text-right">আজ বিক্রয়মূল্য</th>
                <th className="py-3 px-4 font-semibold text-right">আজ দিয়েছেন</th>
                <th className="py-3 px-4 font-semibold text-right">আজ বাকি</th>
                <th className="py-3 px-4 font-semibold text-right">মোট পাওনা</th>
                <th className="py-3 px-4 text-center">অ্যাকশন</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {buyers.length > 0 ? (
                buyers.map((b) => (
                  <tr key={b._id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4">
                      <span className="font-bold text-slate-900 block text-xs">{b.name}</span>
                      <span className="text-[10px] text-slate-400 font-mono">{b.partyNo}</span>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-600">{b.phone || '-'}</td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-blue-700">
                      {formatNumber(parseFloat(b.todayRmPurchased).toLocaleString())} RM
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                      ৳{formatNumber(parseFloat(b.todaySalesValueBDT).toLocaleString())}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-slate-600">
                      ৳{formatNumber(parseFloat(b.todayReceivedBDT).toLocaleString())}
                    </td>
                    <td className="py-3 px-4 text-right font-mono">
                      {parseFloat(b.todayDueBDT) > 0 ? (
                        <span className="font-bold text-rose-600">
                          ৳{formatNumber(parseFloat(b.todayDueBDT).toLocaleString())}
                        </span>
                      ) : (
                        <span className="text-slate-400">০</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-mono">
                      {parseFloat(b.totalDueBDT) > 0 ? (
                        <span className="font-black text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-200">
                          ৳{formatNumber(parseFloat(b.totalDueBDT).toLocaleString())}
                        </span>
                      ) : (
                        <span className="font-semibold text-slate-500 text-[10px]">০</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <button
                        onClick={() => openBuyerProfile(b)}
                        className="px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold text-[11px] inline-flex items-center space-x-1"
                      >
                        <Eye className="w-3.5 h-3.5 text-blue-600" />
                        <span>হিসাব দেখুন</span>
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400 text-xs">
                    কোনো ক্রেতা পাওয়া যায়নি
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Buyer Profile & Ledger Drawer / Modal */}
      {activeBuyer && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-6 max-w-2xl w-full shadow-2xl border border-slate-200 max-h-[90vh] flex flex-col space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="font-black text-slate-900 text-base">{activeBuyer.name} - খতিয়ান বিবরণী</h3>
                <span className="text-xs text-slate-500 font-mono">মোবাইল: {activeBuyer.phone}</span>
              </div>
              <button
                onClick={() => setActiveBuyer(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Buyer Due Balance Highlight */}
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-emerald-800 uppercase tracking-wider block">
                  বর্তমানে মোট পাওনা টাকা:
                </span>
                <span className="text-2xl font-black text-emerald-700 font-mono">
                  ৳ {formatNumber(parseFloat(activeBuyer.totalDueBDT).toLocaleString())} BDT
                </span>
              </div>
              {parseFloat(activeBuyer.totalDueBDT) > 0 && (
                <button
                  onClick={() => {
                    setReceiptAmount(activeBuyer.totalDueBDT);
                    setShowReceiptModal(true);
                  }}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md shadow-emerald-600/20"
                >
                  টাকা গ্রহণ করুন
                </button>
              )}
            </div>

            {/* Transactions History Tab */}
            <div className="flex-1 overflow-y-auto space-y-3">
              <h4 className="font-bold text-xs text-slate-700 uppercase tracking-wider">
                RM বিক্রির ইতিহাস (Sales History)
              </h4>
              <div className="border border-slate-200 rounded-2xl overflow-hidden">
                <table className="w-full text-left text-xs font-mono">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 text-[10px]">
                      <th className="p-2">ভাউচার / তারিখ</th>
                      <th className="p-2 text-right">RM পরিমাণ</th>
                      <th className="p-2 text-right">বিক্রি দর</th>
                      <th className="p-2 text-right">মোট বিক্রয়মূল্য</th>
                      <th className="p-2 text-right">পেয়েছি</th>
                      <th className="p-2 text-right">বাকি</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {ledgerData?.sales && ledgerData.sales.length > 0 ? (
                      ledgerData.sales.map((s: any) => (
                        <tr key={s._id}>
                          <td className="p-2">
                            <span className="font-bold text-slate-900 block">{s.voucherNo}</span>
                            <span className="text-[10px] text-slate-400">
                              {new Date(s.date).toLocaleDateString()}
                            </span>
                          </td>
                          <td className="p-2 text-right font-bold text-blue-700">
                            {formatNumber(parseFloat(s.rmAmount).toLocaleString())} RM
                          </td>
                          <td className="p-2 text-right text-slate-700">৳{formatNumber(s.rate)}</td>
                          <td className="p-2 text-right font-bold text-slate-900">৳{formatNumber(parseFloat(s.totalBDT).toLocaleString())}</td>
                          <td className="p-2 text-right text-slate-700">৳{formatNumber(parseFloat(s.receivedBDT).toLocaleString())}</td>
                          <td className="p-2 text-right text-rose-600 font-bold">৳{formatNumber(parseFloat(s.dueBDT).toLocaleString())}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={6} className="p-4 text-center text-slate-400 text-xs">
                          কোনো পূর্বের বিক্রয় রেকর্ড নেই
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Receipts Ledger */}
              {ledgerData?.receipts && ledgerData.receipts.length > 0 && (
                <div className="space-y-2 pt-2">
                  <h4 className="font-bold text-xs text-slate-700 uppercase tracking-wider">
                    টাকা গ্রহণের ইতিহাস (Receipts)
                  </h4>
                  <div className="border border-slate-200 rounded-2xl overflow-hidden">
                    <table className="w-full text-left text-xs font-mono">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 text-[10px]">
                          <th className="p-2">তারিখ / ট্রানজেকশন</th>
                          <th className="p-2">হিসাব</th>
                          <th className="p-2 text-right">প্রাপ্ত টাকা</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {ledgerData.receipts.map((r: any) => (
                          <tr key={r._id}>
                            <td className="p-2">
                              <span className="font-bold text-slate-900 block">{r.transactionNo}</span>
                              <span className="text-[10px] text-slate-400">{new Date(r.date).toLocaleDateString()}</span>
                            </td>
                            <td className="p-2 text-slate-700">{r.accountName || 'Cash Drawer'}</td>
                            <td className="p-2 text-right font-bold text-emerald-700">
                              ৳{formatNumber(parseFloat(r.amountBDT).toLocaleString())} BDT
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            <div className="pt-2 flex justify-end border-t border-slate-100">
              <button
                onClick={() => setActiveBuyer(null)}
                className="px-5 py-2 rounded-xl bg-slate-900 text-white font-bold text-xs"
              >
                বন্ধ করুন
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Receipt Modal for Specific Buyer */}
      {showReceiptModal && activeBuyer && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-60">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-sm">
                {activeBuyer.name} এর কাছ থেকে টাকা গ্রহণ
              </h3>
              <button onClick={() => setShowReceiptModal(false)} className="p-1 rounded-lg text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>

            {modalMsg && (
              <div
                className={`p-3 rounded-xl text-xs font-semibold flex items-center space-x-2 ${
                  modalMsg.type === 'success' ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{modalMsg.text}</span>
              </div>
            )}

            <form onSubmit={handleMakeReceipt} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">কত টাকা গ্রহণ করছেন</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={receiptAmount}
                  onChange={(e) => setReceiptAmount(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 text-sm font-mono font-bold text-slate-900 outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">কোন হিসাবে জমা হচ্ছে</label>
                <select
                  value={receiptAccountId}
                  onChange={(e) => setReceiptAccountId(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-800 outline-none focus:border-blue-500 bg-white"
                >
                  {accounts.map((a) => (
                    <option key={a._id} value={a._id}>
                      {a.accountName} (৳{parseFloat(a.balanceBDT || '0').toLocaleString()})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">মন্তব্য</label>
                <input
                  type="text"
                  placeholder="বিবরণ..."
                  value={receiptNotes}
                  onChange={(e) => setReceiptNotes(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 text-xs text-slate-800 outline-none focus:border-blue-500"
                />
              </div>

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowReceiptModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={modalLoading}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-600/20"
                >
                  {modalLoading ? 'গ্রহণ হচ্ছে...' : 'নিশ্চিত করুন'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add New Buyer Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-sm">+ নতুন ক্রেতা / ডিলার যোগ করুন</h3>
              <button onClick={() => setShowAddModal(false)} className="p-1 rounded-lg text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>

            {modalMsg && (
              <div
                className={`p-3 rounded-xl text-xs font-semibold flex items-center space-x-2 ${
                  modalMsg.type === 'success' ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{modalMsg.text}</span>
              </div>
            )}

            <form onSubmit={handleAddBuyer} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">ক্রেতার নাম / প্রতিষ্ঠান</label>
                <input
                  type="text"
                  required
                  placeholder="যেমন: করিম এক্সচেঞ্জ"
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

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">ঠিকানা (ঐচ্ছিক)</label>
                <input
                  type="text"
                  placeholder="যেমন: মতিঝিল / চকবাজার"
                  value={newAddress}
                  onChange={(e) => setNewAddress(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 text-xs text-slate-800 outline-none focus:border-blue-500"
                />
              </div>

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={modalLoading}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-500/20"
                >
                  সংরক্ষণ করুন
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
