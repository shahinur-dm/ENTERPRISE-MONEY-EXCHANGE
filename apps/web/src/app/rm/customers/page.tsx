'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Users,
  Search,
  Plus,
  ArrowDownLeft,
  Phone,
  FileText,
  DollarSign,
  Calendar,
  X,
  CheckCircle2,
  AlertCircle,
  Eye,
  RefreshCw,
} from 'lucide-react';
import { ApiClient } from '@/lib/api-client';
import { useI18n } from '@/lib/i18n';

interface CustomerItem {
  _id: string;
  partyNo: string;
  name: string;
  phone: string;
  address?: string;
  todayRmProvided: string;
  todayPayableBDT: string;
  todayPaidBDT: string;
  todayDueBDT: string;
  totalDueBDT: string;
}

export default function CustomersPage() {
  const { formatNumber } = useI18n();
  const [customers, setCustomers] = useState<CustomerItem[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  // Modals & Profile
  const [showAddModal, setShowAddModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newAddress, setNewAddress] = useState('');
  const [modalLoading, setModalLoading] = useState(false);
  const [modalMsg, setModalMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Customer Profile & Ledger Drawer
  const [activeCustomer, setActiveCustomer] = useState<CustomerItem | null>(null);
  const [ledgerData, setLedgerData] = useState<any | null>(null);
  const [ledgerLoading, setLedgerLoading] = useState(false);

  // Payment Modal
  const [showPayModal, setShowPayModal] = useState(false);
  const [payAmount, setPayAmount] = useState('');
  const [accounts, setAccounts] = useState<any[]>([]);
  const [payAccountId, setPayAccountId] = useState('');
  const [payNotes, setPayNotes] = useState('');

  const fetchCustomers = async () => {
    try {
      setLoading(true);
      const query = search ? `?search=${encodeURIComponent(search)}` : '';
      const res = await ApiClient.request(`/rm/customers${query}`);
      if (res.success && Array.isArray(res.data)) {
        setCustomers(res.data);
      }
    } catch (err) {
      console.error('Error fetching customers:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchAccounts = async () => {
    try {
      const res = await ApiClient.request('/currency/accounts');
      if (res.success && Array.isArray(res.data)) {
        setAccounts(res.data);
        if (res.data.length > 0) setPayAccountId(res.data[0]._id);
      }
    } catch (err) {
      console.error('Error fetching accounts:', err);
    }
  };

  useEffect(() => {
    fetchCustomers();
    fetchAccounts();
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchCustomers();
  };

  const openCustomerProfile = async (cust: CustomerItem) => {
    setActiveCustomer(cust);
    setLedgerLoading(true);
    try {
      const res = await ApiClient.request(`/rm/customers/${cust._id}/ledger`);
      if (res.success && res.data) {
        setLedgerData(res.data);
      }
    } catch (err) {
      console.error('Error loading ledger:', err);
    } finally {
      setLedgerLoading(false);
    }
  };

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
          address: newAddress.trim(),
          partyType: 'CUSTOMER',
        }),
      });
      if (res.success) {
        setModalMsg({ type: 'success', text: 'নতুন গ্রাহক যোগ করা হয়েছে!' });
        setTimeout(() => {
          setShowAddModal(false);
          setModalMsg(null);
          setNewName('');
          setNewPhone('');
          setNewAddress('');
          fetchCustomers();
        }, 1000);
      } else {
        setModalMsg({ type: 'error', text: res.message || 'গ্রাহক যোগ করা যায়নি' });
      }
    } catch (err: any) {
      setModalMsg({ type: 'error', text: err.message || 'Error occurred' });
    } finally {
      setModalLoading(false);
    }
  };

  const handleMakePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCustomer || !payAmount) return;
    setModalLoading(true);
    setModalMsg(null);
    try {
      const res = await ApiClient.request('/rm/customers/payment', {
        method: 'POST',
        body: JSON.stringify({
          partyId: activeCustomer._id,
          amountBDT: payAmount,
          paymentAccountId: payAccountId,
          notes: payNotes,
        }),
      });
      if (res.success) {
        setModalMsg({ type: 'success', text: 'টাকা পরিশোধ সফল হয়েছে!' });
        setTimeout(() => {
          setShowPayModal(false);
          setModalMsg(null);
          setPayAmount('');
          setPayNotes('');
          fetchCustomers();
          openCustomerProfile(activeCustomer);
        }, 1000);
      } else {
        setModalMsg({ type: 'error', text: res.message || 'টাকা পরিশোধ ব্যর্থ হয়েছে' });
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
            <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
              <Users className="w-5 h-5" />
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              গ্রাহক তালিকা ও খতিয়ান (Customers & Dues)
            </h1>
          </div>
          <p className="text-xs text-slate-500 font-medium mt-1">
            যে সকল গ্রাহকের কাছ থেকে RM সংগ্রহ করা হয় তাদের মোট হিসাব, আজকের লেনদেন ও বকেয়া পাওনা।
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
          <span>+ নতুন গ্রাহক যোগ করুন</span>
        </button>
      </div>

      {/* Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
        <form onSubmit={handleSearch} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
            <input
              type="text"
              placeholder="গ্রাহকের নাম বা মোবাইল নম্বর দিয়ে খুঁজুন..."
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

      {/* Customers Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-500 text-[11px] uppercase font-bold tracking-wider">
                <th className="py-3 px-4 font-semibold">গ্রাহকের নাম</th>
                <th className="py-3 px-4 font-semibold">মোবাইল নম্বর</th>
                <th className="py-3 px-4 font-semibold text-right">আজ RM দিয়েছেন</th>
                <th className="py-3 px-4 font-semibold text-right">আজ পাওয়ার কথা</th>
                <th className="py-3 px-4 font-semibold text-right">আজ পেয়েছেন</th>
                <th className="py-3 px-4 font-semibold text-right">আজ বাকি</th>
                <th className="py-3 px-4 font-semibold text-right">মোট বাকি</th>
                <th className="py-3 px-4 text-center">অ্যাকশন</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {customers.length > 0 ? (
                customers.map((c) => (
                  <tr key={c._id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4">
                      <span className="font-bold text-slate-900 block text-xs">{c.name}</span>
                      <span className="text-[10px] text-slate-400 font-mono">{c.partyNo}</span>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-600">{c.phone || '-'}</td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-emerald-700">
                      {formatNumber(parseFloat(c.todayRmProvided).toLocaleString())} RM
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                      ৳{formatNumber(parseFloat(c.todayPayableBDT).toLocaleString())}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-slate-600">
                      ৳{formatNumber(parseFloat(c.todayPaidBDT).toLocaleString())}
                    </td>
                    <td className="py-3 px-4 text-right font-mono">
                      {parseFloat(c.todayDueBDT) > 0 ? (
                        <span className="font-bold text-rose-600">
                          ৳{formatNumber(parseFloat(c.todayDueBDT).toLocaleString())}
                        </span>
                      ) : (
                        <span className="text-slate-400">০</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-mono">
                      {parseFloat(c.totalDueBDT) > 0 ? (
                        <span className="font-black text-rose-600 bg-rose-50 px-2 py-0.5 rounded-lg border border-rose-200">
                          ৳{formatNumber(parseFloat(c.totalDueBDT).toLocaleString())}
                        </span>
                      ) : (
                        <span className="font-semibold text-emerald-600 text-[10px] bg-emerald-50 px-2 py-0.5 rounded-lg">
                          পরিশোধিত
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <button
                        onClick={() => openCustomerProfile(c)}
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
                    কোনো গ্রাহক পাওয়া যায়নি
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Customer Profile & Ledger Drawer / Modal */}
      {activeCustomer && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-6 max-w-2xl w-full shadow-2xl border border-slate-200 max-h-[90vh] flex flex-col space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="font-black text-slate-900 text-base">{activeCustomer.name} - খতিয়ান বিবরণী</h3>
                <span className="text-xs text-slate-500 font-mono">মোবাইল: {activeCustomer.phone}</span>
              </div>
              <button
                onClick={() => setActiveCustomer(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Customer Due Balance Highlight */}
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-rose-800 uppercase tracking-wider block">
                  বর্তমানে মোট বাকি পাওনা:
                </span>
                <span className="text-2xl font-black text-rose-700 font-mono">
                  ৳ {formatNumber(parseFloat(activeCustomer.totalDueBDT).toLocaleString())} BDT
                </span>
              </div>
              {parseFloat(activeCustomer.totalDueBDT) > 0 && (
                <button
                  onClick={() => {
                    setPayAmount(activeCustomer.totalDueBDT);
                    setShowPayModal(true);
                  }}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-md shadow-rose-600/20"
                >
                  টাকা পরিশোধ করুন
                </button>
              )}
            </div>

            {/* Transactions History Tab */}
            <div className="flex-1 overflow-y-auto space-y-3">
              <h4 className="font-bold text-xs text-slate-700 uppercase tracking-wider">
                RM সংগ্রহের ইতিহাস (Collection History)
              </h4>
              <div className="border border-slate-200 rounded-2xl overflow-hidden">
                <table className="w-full text-left text-xs font-mono">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 text-[10px]">
                      <th className="p-2">ভাউচার / তারিখ</th>
                      <th className="p-2 text-right">RM পরিমাণ</th>
                      <th className="p-2 text-right">দর</th>
                      <th className="p-2 text-right">মোট টাকা</th>
                      <th className="p-2 text-right">দিয়েছেন</th>
                      <th className="p-2 text-right">বাকি</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {ledgerData?.purchases && ledgerData.purchases.length > 0 ? (
                      ledgerData.purchases.map((p: any) => (
                        <tr key={p._id}>
                          <td className="p-2">
                            <span className="font-bold text-slate-900 block">{p.voucherNo}</span>
                            <span className="text-[10px] text-slate-400">
                              {new Date(p.date).toLocaleDateString()}
                            </span>
                          </td>
                          <td className="p-2 text-right font-bold text-emerald-700">
                            {formatNumber(parseFloat(p.rmAmount).toLocaleString())} RM
                          </td>
                          <td className="p-2 text-right text-slate-700">৳{formatNumber(p.rate)}</td>
                          <td className="p-2 text-right font-bold text-slate-900">৳{formatNumber(parseFloat(p.totalBDT).toLocaleString())}</td>
                          <td className="p-2 text-right text-slate-700">৳{formatNumber(parseFloat(p.paidBDT).toLocaleString())}</td>
                          <td className="p-2 text-right text-rose-600 font-bold">৳{formatNumber(parseFloat(p.dueBDT).toLocaleString())}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={6} className="p-4 text-center text-slate-400 text-xs">
                          কোনো পূর্বের সংগ্রহ রেকর্ড নেই
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Payments Ledger */}
              {ledgerData?.payments && ledgerData.payments.length > 0 && (
                <div className="space-y-2 pt-2">
                  <h4 className="font-bold text-xs text-slate-700 uppercase tracking-wider">
                    পরিশোধের ইতিহাস (Payment Receipts)
                  </h4>
                  <div className="border border-slate-200 rounded-2xl overflow-hidden">
                    <table className="w-full text-left text-xs font-mono">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 text-[10px]">
                          <th className="p-2">তারিখ / ট্রানজেকশন</th>
                          <th className="p-2">পরিশোধের মাধ্যম</th>
                          <th className="p-2 text-right">পরিশোধিত টাকা</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {ledgerData.payments.map((pm: any) => (
                          <tr key={pm._id}>
                            <td className="p-2">
                              <span className="font-bold text-slate-900 block">{pm.transactionNo}</span>
                              <span className="text-[10px] text-slate-400">{new Date(pm.date).toLocaleDateString()}</span>
                            </td>
                            <td className="p-2 text-slate-700">{pm.accountName || 'Cash Drawer'}</td>
                            <td className="p-2 text-right font-bold text-emerald-700">
                              ৳{formatNumber(parseFloat(pm.amountBDT).toLocaleString())} BDT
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
                onClick={() => setActiveCustomer(null)}
                className="px-5 py-2 rounded-xl bg-slate-900 text-white font-bold text-xs"
              >
                বন্ধ করুন
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Pay Modal for Specific Customer */}
      {showPayModal && activeCustomer && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-60">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-sm">
                {activeCustomer.name} কে টাকা পরিশোধ
              </h3>
              <button onClick={() => setShowPayModal(false)} className="p-1 rounded-lg text-slate-400">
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

            <form onSubmit={handleMakePayment} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">কত টাকা দিচ্ছেন</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 text-sm font-mono font-bold text-slate-900 outline-none focus:border-rose-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">হিসাব সিলেক্ট করুন</label>
                <select
                  value={payAccountId}
                  onChange={(e) => setPayAccountId(e.target.value)}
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
                  value={payNotes}
                  onChange={(e) => setPayNotes(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 text-xs text-slate-800 outline-none focus:border-blue-500"
                />
              </div>

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowPayModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={modalLoading}
                  className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-md shadow-rose-600/20"
                >
                  {modalLoading ? 'পরিশোধ হচ্ছে...' : 'নিশ্চিত করুন'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add New Customer Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-sm">+ নতুন গ্রাহক যোগ করুন</h3>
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

            <form onSubmit={handleAddCustomer} className="space-y-3">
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

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">ঠিকানা (ঐচ্ছিক)</label>
                <input
                  type="text"
                  placeholder="যেমন: কুয়ালালামপুর / ঢাকা"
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
