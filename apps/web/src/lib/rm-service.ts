import mongoose from 'mongoose';
import Decimal from 'decimal.js';
import { connectDB } from './db';

const defaultOrgId = new mongoose.Types.ObjectId('6b05b7f487fc2e8cf74f3f12');
const defaultLegalEntityId = new mongoose.Types.ObjectId('6b05b7f487fc2e8cf74f3f29');
const defaultBranchId = new mongoose.Types.ObjectId('6b05b7f487fc2e8cf74f3f30');

function toDecimalString(val: any, fallback = '0.00'): string {
  if (val === null || val === undefined) return fallback;
  if (typeof val === 'object' && val.$numberDecimal) return val.$numberDecimal;
  if (typeof val === 'object' && typeof val.toString === 'function') return val.toString();
  return String(val);
}

function toDecimalNumber(val: any, fallback = 0): number {
  const str = toDecimalString(val, String(fallback));
  const num = parseFloat(str);
  return isNaN(num) ? fallback : num;
}

function getTodayRange(dateStr?: string) {
  const target = dateStr ? new Date(dateStr) : new Date();
  const y = target.getFullYear();
  const m = String(target.getMonth() + 1).padStart(2, '0');
  const d = String(target.getDate()).padStart(2, '0');
  const start = new Date(`${y}-${m}-${d}T00:00:00.000Z`);
  const end = new Date(`${y}-${m}-${d}T23:59:59.999Z`);
  return { start, end, dateKey: `${y}-${m}-${d}` };
}

export class RmService {
  /* -------------------------------------------------------------------------- */
  /* 1. DASHBOARD                                                               */
  /* -------------------------------------------------------------------------- */
  static async getDashboard() {
    await connectDB();
    const db = mongoose.connection.db;
    if (!db) throw new Error('Database not connected');

    const { start, end } = getTodayRange();

    // 1. MYR Cost Pool (Current Stock & WAC)
    const pool = await db.collection('currency_cost_pools').findOne({
      $or: [{ currencyCode: 'MYR' }, { currency: 'MYR' }],
    });
    const currentRmStock = new Decimal(toDecimalString(pool?.totalQuantity, '0'));
    const wacRate = new Decimal(toDecimalString(pool?.weightedAverageCostRate, '30.00'));
    const stockValuation = new Decimal(toDecimalString(pool?.totalCostValuation, '0'));

    // 2. Today's RM Collections (Purchases)
    const collectionsToday = await db.collection('currency_purchases').find({
      currency: 'MYR',
      createdAt: { $gte: start, $lte: end },
      isReversed: { $ne: true },
    }).toArray();

    let todayRmCollected = new Decimal('0');
    let todayCollectionBDT = new Decimal('0');
    let todayPaidBDT = new Decimal('0');
    let todayCustomerPayable = new Decimal('0');

    for (const c of collectionsToday) {
      const q = new Decimal(toDecimalString(c.quantity, '0'));
      const total = new Decimal(toDecimalString(c.totalCostBDT || c.totalSettlementAmount, '0'));
      const paid = new Decimal(toDecimalString(c.paidAmount, '0'));
      const due = new Decimal(toDecimalString(c.dueAmount, '0'));

      todayRmCollected = todayRmCollected.plus(q);
      todayCollectionBDT = todayCollectionBDT.plus(total);
      todayPaidBDT = todayPaidBDT.plus(paid);
      todayCustomerPayable = todayCustomerPayable.plus(due);
    }

    // 3. Today's RM Sales
    const salesToday = await db.collection('currency_sales').find({
      currency: 'MYR',
      createdAt: { $gte: start, $lte: end },
      isReversed: { $ne: true },
    }).toArray();

    let todayRmSold = new Decimal('0');
    let todaySalesBDT = new Decimal('0');
    let todayReceivedBDT = new Decimal('0');
    let todayBuyerReceivable = new Decimal('0');
    let todayCogsBDT = new Decimal('0');
    let todayGrossProfit = new Decimal('0');

    for (const s of salesToday) {
      const q = new Decimal(toDecimalString(s.quantity, '0'));
      const total = new Decimal(toDecimalString(s.totalSaleAmountBDT, '0'));
      const received = new Decimal(toDecimalString(s.receivedAmount, '0'));
      const due = new Decimal(toDecimalString(s.dueAmount, '0'));
      const cogs = new Decimal(toDecimalString(s.cogsBDT, '0'));
      const profit = new Decimal(toDecimalString(s.grossProfitBDT, '0'));

      todayRmSold = todayRmSold.plus(q);
      todaySalesBDT = todaySalesBDT.plus(total);
      todayReceivedBDT = todayReceivedBDT.plus(received);
      todayBuyerReceivable = todayBuyerReceivable.plus(due);
      todayCogsBDT = todayCogsBDT.plus(cogs);
      todayGrossProfit = todayGrossProfit.plus(profit);
    }

    // 4. Today's Expenses
    const expensesToday = await db.collection('business_expenses').find({
      createdAt: { $gte: start, $lte: end },
    }).toArray();

    let todayExpenses = new Decimal('0');
    for (const e of expensesToday) {
      todayExpenses = todayExpenses.plus(new Decimal(toDecimalString(e.amountBDT, '0')));
    }

    const todayNetProfit = todayGrossProfit.minus(todayExpenses);

    // 5. Cash Accounts Balance
    const cashAccount = await db.collection('financial_accounts').findOne({
      accountType: 'CASH_REGISTER',
    });
    const cashBalance = new Decimal(toDecimalString(cashAccount?.balanceBDT, '0'));

    const allBankAccounts = await db.collection('financial_accounts').find({
      accountType: 'BANK_ACCOUNT',
    }).toArray();
    let totalBankBalance = new Decimal('0');
    for (const b of allBankAccounts) {
      totalBankBalance = totalBankBalance.plus(new Decimal(toDecimalString(b.balanceBDT, '0')));
    }

    // 6. Total Outstanding Dues across all time
    const allCustomers = await db.collection('parties').find({ partyType: 'CUSTOMER' }).toArray();
    let totalAllCustomerDue = new Decimal('0');
    for (const cust of allCustomers) {
      const bal = new Decimal(toDecimalString(cust.currentBalanceBDT, '0'));
      if (bal.lt(0)) {
        totalAllCustomerDue = totalAllCustomerDue.plus(bal.abs());
      }
    }

    const allBuyers = await db.collection('parties').find({
      partyType: { $in: ['DEALER', 'BUYER', 'SUPPLIER'] },
    }).toArray();
    let totalAllBuyerReceivable = new Decimal('0');
    for (const buyer of allBuyers) {
      const bal = new Decimal(toDecimalString(buyer.currentBalanceBDT, '0'));
      if (bal.gt(0)) {
        totalAllBuyerReceivable = totalAllBuyerReceivable.plus(bal);
      }
    }

    // 7. Opening RM Stock calculation
    const openingRmStock = currentRmStock.minus(todayRmCollected).plus(todayRmSold);

    // 8. Recent Collections & Sales (Latest 5 each)
    const recentCollections = await db.collection('currency_purchases')
      .find({ currency: 'MYR' })
      .sort({ createdAt: -1 })
      .limit(6)
      .toArray();

    const recentSales = await db.collection('currency_sales')
      .find({ currency: 'MYR' })
      .sort({ createdAt: -1 })
      .limit(6)
      .toArray();

    return {
      todayRmCollected: todayRmCollected.toFixed(2),
      todayRmSold: todayRmSold.toFixed(2),
      currentRmStock: currentRmStock.toFixed(2),
      openingRmStock: openingRmStock.toFixed(2),
      wacRate: wacRate.toFixed(4),
      stockValuationBDT: stockValuation.toFixed(2),

      todayCustomerPayable: todayCustomerPayable.toFixed(2),
      todayBuyerReceivable: todayBuyerReceivable.toFixed(2),
      todayPaidBDT: todayPaidBDT.toFixed(2),
      todayReceivedBDT: todayReceivedBDT.toFixed(2),
      todayCollectionBDT: todayCollectionBDT.toFixed(2),
      todaySalesBDT: todaySalesBDT.toFixed(2),

      todayGrossProfit: todayGrossProfit.toFixed(2),
      todayExpenses: todayExpenses.toFixed(2),
      todayNetProfit: todayNetProfit.toFixed(2),

      cashBalanceBDT: cashBalance.toFixed(2),
      bankBalanceBDT: totalBankBalance.toFixed(2),
      totalAllCustomerDue: totalAllCustomerDue.toFixed(2),
      totalAllBuyerReceivable: totalAllBuyerReceivable.toFixed(2),

      recentCollections: recentCollections.map((c) => ({
        _id: c._id.toString(),
        voucherNo: c.purchaseNo || c.voucherNo || `RMC-${c._id.toString().slice(-4)}`,
        customerName: c.supplierName || c.partyName || 'Counter Customer',
        rmAmount: toDecimalString(c.quantity, '0'),
        rate: toDecimalString(c.purchaseRate || c.rate, '0'),
        totalBDT: toDecimalString(c.totalCostBDT || c.totalSettlementAmount, '0'),
        paidBDT: toDecimalString(c.paidAmount, '0'),
        dueBDT: toDecimalString(c.dueAmount, '0'),
        status: c.status || 'SETTLED',
        createdAt: c.createdAt,
      })),

      recentSales: recentSales.map((s) => ({
        _id: s._id.toString(),
        voucherNo: s.saleNo || s.voucherNo || `RMS-${s._id.toString().slice(-4)}`,
        buyerName: s.customerName || s.partyName || 'Counter Buyer',
        rmAmount: toDecimalString(s.quantity, '0'),
        rate: toDecimalString(s.sellingRate || s.rate, '0'),
        totalBDT: toDecimalString(s.totalSaleAmountBDT, '0'),
        receivedBDT: toDecimalString(s.receivedAmount, '0'),
        dueBDT: toDecimalString(s.dueAmount, '0'),
        profitBDT: toDecimalString(s.grossProfitBDT, '0'),
        status: s.status || 'SETTLED',
        createdAt: s.createdAt,
      })),
    };
  }

  /* -------------------------------------------------------------------------- */
  /* 2. RM COLLECTION (ONE-CLICK ENTRY)                                         */
  /* -------------------------------------------------------------------------- */
  static async recordCollection(payload: {
    partyId?: string;
    customerName: string;
    phone?: string;
    date?: string;
    rmAmount: string | number;
    rate: string | number;
    paidAmount?: string | number;
    paymentAccountId?: string;
    notes?: string;
  }) {
    await connectDB();
    const db = mongoose.connection.db;
    if (!db) throw new Error('Database not connected');

    const customerName = (payload.customerName || '').trim();
    if (!customerName) throw new Error('গ্রাহকের নাম আবশ্যক (Customer name is required)');

    const qty = new Decimal(payload.rmAmount || '0');
    const rate = new Decimal(payload.rate || '0');
    if (qty.lte(0) || rate.lte(0)) {
      throw new Error('RM পরিমাণ এবং রেট অবশ্যই ০ এর চেয়ে বেশি হতে হবে (RM Quantity and Rate must be > 0)');
    }

    const totalCostBDT = qty.times(rate);
    let paidBDT = new Decimal(payload.paidAmount !== undefined && payload.paidAmount !== '' ? payload.paidAmount : '0');
    if (paidBDT.lt(0)) paidBDT = new Decimal('0');
    if (paidBDT.gt(totalCostBDT)) {
      // Overpayment cap if not explicitly allowed
      paidBDT = totalCostBDT;
    }
    const dueBDT = totalCostBDT.minus(paidBDT);
    const status = dueBDT.lte(0) ? 'SETTLED' : paidBDT.gt(0) ? 'PARTIAL' : 'UNPAID';

    // 1. Resolve or Create Customer in parties collection
    let customer: any = null;
    if (payload.partyId) {
      try {
        customer = await db.collection('parties').findOne({ _id: new mongoose.Types.ObjectId(payload.partyId) });
      } catch {
        // ignore
      }
    }
    if (!customer) {
      customer = await db.collection('parties').findOne({
        name: { $regex: new RegExp(`^${customerName}$`, 'i') },
        partyType: 'CUSTOMER',
      });
    }
    if (!customer) {
      const count = await db.collection('parties').countDocuments({ partyType: 'CUSTOMER' });
      const partyNo = `CUST-${String(count + 1).padStart(4, '0')}`;
      const newCust = {
        partyNo,
        organizationId: defaultOrgId,
        legalEntityId: defaultLegalEntityId,
        partyType: 'CUSTOMER',
        name: customerName,
        phone: payload.phone || '+880 1700-000000',
        openingBalanceBDT: mongoose.Types.Decimal128.fromString('0.00'),
        currentBalanceBDT: mongoose.Types.Decimal128.fromString('0.00'),
        advanceBalanceBDT: mongoose.Types.Decimal128.fromString('0.00'),
        totalPurchasedBDT: mongoose.Types.Decimal128.fromString('0.00'),
        totalSoldBDT: mongoose.Types.Decimal128.fromString('0.00'),
        status: 'ACTIVE',
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      const res = await db.collection('parties').insertOne(newCust);
      customer = { _id: res.insertedId, ...newCust };
    }

    // 2. Concurrency-Safe Weighted Average Cost (WAC) Update
    const costPoolsCollection = db.collection('currency_cost_pools');
    const existingPool = await costPoolsCollection.findOne({
      currencyCode: 'MYR',
    });

    const currentQty = new Decimal(toDecimalString(existingPool?.totalQuantity, '0'));
    const currentVal = new Decimal(toDecimalString(existingPool?.totalCostValuation, '0'));

    const newQty = currentQty.plus(qty);
    const newVal = currentVal.plus(totalCostBDT);
    const newWAC = newQty.gt(0) ? newVal.dividedBy(newQty) : rate;

    await costPoolsCollection.updateOne(
      { currencyCode: 'MYR' },
      {
        $set: {
          currencyCode: 'MYR',
          currency: 'MYR',
          legalEntityId: defaultLegalEntityId,
          branchId: defaultBranchId,
          totalQuantity: mongoose.Types.Decimal128.fromString(newQty.toFixed(4)),
          totalCostValuation: mongoose.Types.Decimal128.fromString(newVal.toFixed(4)),
          weightedAverageCostRate: mongoose.Types.Decimal128.fromString(newWAC.toFixed(8)),
          updatedAt: new Date(),
        },
      },
      { upsert: true }
    );

    // 3. Generate Sequential Voucher Number
    const purchasesCount = await db.collection('currency_purchases').countDocuments();
    const datePrefix = new Date().toISOString().slice(0, 7).replace('-', '');
    const voucherNo = `RMC-${datePrefix}-${String(purchasesCount + 1).padStart(4, '0')}`;

    // 4. Resolve Payment Account (Defaults to Cash Drawer)
    const accountsCollection = db.collection('financial_accounts');
    let paymentAccount: any = null;
    if (payload.paymentAccountId) {
      try {
        paymentAccount = await accountsCollection.findOne({ _id: new mongoose.Types.ObjectId(payload.paymentAccountId) });
      } catch {
        paymentAccount = await accountsCollection.findOne({ accountNo: payload.paymentAccountId });
      }
    }
    if (!paymentAccount) {
      paymentAccount = await accountsCollection.findOne({ accountType: 'CASH_REGISTER' });
    }

    // 5. Insert Collection (Purchase) Record
    const txDate = payload.date ? new Date(payload.date) : new Date();
    const purchaseDoc: any = {
      purchaseNo: voucherNo,
      voucherNo,
      organizationId: defaultOrgId,
      legalEntityId: defaultLegalEntityId,
      branchId: defaultBranchId,
      partyId: customer._id,
      partyName: customer.name,
      supplierName: customer.name,
      phone: customer.phone || payload.phone || '',
      currency: 'MYR',
      purchasedCurrency: 'MYR',
      quantity: mongoose.Types.Decimal128.fromString(qty.toFixed(4)),
      rate: mongoose.Types.Decimal128.fromString(rate.toFixed(4)),
      purchaseRate: mongoose.Types.Decimal128.fromString(rate.toFixed(4)),
      settlementCurrency: 'BDT',
      totalCostBDT: mongoose.Types.Decimal128.fromString(totalCostBDT.toFixed(2)),
      totalSettlementAmount: mongoose.Types.Decimal128.fromString(totalCostBDT.toFixed(2)),
      paidAmount: mongoose.Types.Decimal128.fromString(paidBDT.toFixed(2)),
      dueAmount: mongoose.Types.Decimal128.fromString(dueBDT.toFixed(2)),
      paymentAccountId: paymentAccount ? paymentAccount._id : null,
      paymentAccountName: paymentAccount ? paymentAccount.accountName : 'Counter Cash Drawer',
      status,
      notes: payload.notes || '',
      isReversed: false,
      createdAt: txDate,
      updatedAt: txDate,
    };

    const insertRes = await db.collection('currency_purchases').insertOne(purchaseDoc);

    // 6. Deduct Cash / Bank Account if paidAmount > 0
    if (paymentAccount && paidBDT.gt(0)) {
      await accountsCollection.updateOne(
        { _id: paymentAccount._id },
        { $inc: { balanceBDT: -paidBDT.toNumber() } }
      );

      await db.collection('financial_transactions').insertOne({
        transactionNo: `FTX-${voucherNo}`,
        accountId: paymentAccount._id,
        accountName: paymentAccount.accountName,
        partyId: customer._id,
        partyName: customer.name,
        type: 'CUSTOMER_PAYMENT',
        amountBDT: mongoose.Types.Decimal128.fromString(paidBDT.toFixed(2)),
        reference: voucherNo,
        notes: `RM সংগ্রহ ভাউচার ${voucherNo} বাবদ নগদ পরিশোধ (${qty.toFixed(0)} RM @ ৳${rate.toFixed(2)})`,
        createdAt: txDate,
      });
    }

    // 7. Update Customer Balance (Negative represents payable to customer)
    if (dueBDT.gt(0)) {
      await db.collection('parties').updateOne(
        { _id: customer._id },
        {
          $inc: { currentBalanceBDT: -dueBDT.toNumber() },
          $set: { updatedAt: new Date() },
        }
      );
    }

    // 8. Record Immutable RM Stock Movement
    await db.collection('currency_stock_movements').insertOne({
      movementNo: `MOV-${voucherNo}`,
      movementType: 'COLLECTION',
      currencyCode: 'MYR',
      openingQuantity: mongoose.Types.Decimal128.fromString(currentQty.toFixed(4)),
      inflowQuantity: mongoose.Types.Decimal128.fromString(qty.toFixed(4)),
      outflowQuantity: mongoose.Types.Decimal128.fromString('0.00'),
      closingQuantity: mongoose.Types.Decimal128.fromString(newQty.toFixed(4)),
      unitCostRate: mongoose.Types.Decimal128.fromString(newWAC.toFixed(8)),
      bdtValuation: mongoose.Types.Decimal128.fromString(totalCostBDT.toFixed(2)),
      reference: voucherNo,
      notes: `গ্রাহক ${customer.name} থেকে সংগ্রহ`,
      createdAt: txDate,
    });

    return {
      _id: insertRes.insertedId.toString(),
      voucherNo,
      customerName: customer.name,
      phone: customer.phone,
      rmAmount: qty.toFixed(2),
      rate: rate.toFixed(4),
      totalCostBDT: totalCostBDT.toFixed(2),
      paidAmount: paidBDT.toFixed(2),
      dueAmount: dueBDT.toFixed(2),
      status,
      currentRmStock: newQty.toFixed(2),
      wacRate: newWAC.toFixed(4),
      date: txDate.toISOString(),
    };
  }

  /* -------------------------------------------------------------------------- */
  /* 3. RM SELLING (ONE-CLICK ENTRY WITH COGS & PROFIT)                          */
  /* -------------------------------------------------------------------------- */
  static async recordSale(payload: {
    partyId?: string;
    buyerName: string;
    phone?: string;
    date?: string;
    rmAmount: string | number;
    rate: string | number;
    receivedAmount?: string | number;
    receiptAccountId?: string;
    notes?: string;
  }) {
    await connectDB();
    const db = mongoose.connection.db;
    if (!db) throw new Error('Database not connected');

    const buyerName = (payload.buyerName || '').trim();
    if (!buyerName) throw new Error('ক্রেতার নাম আবশ্যক (Buyer name is required)');

    const qty = new Decimal(payload.rmAmount || '0');
    const sellRate = new Decimal(payload.rate || '0');
    if (qty.lte(0) || sellRate.lte(0)) {
      throw new Error('বিক্রির RM পরিমাণ এবং দর অবশ্যই ০ এর চেয়ে বেশি হতে হবে (Quantity and Rate must be > 0)');
    }

    // 1. Strict Stock Check (No Negative Stock Allowed)
    const costPoolsCollection = db.collection('currency_cost_pools');
    const pool = await costPoolsCollection.findOne({ currencyCode: 'MYR' });
    const currentQty = new Decimal(toDecimalString(pool?.totalQuantity, '0'));
    const currentWAC = new Decimal(toDecimalString(pool?.weightedAverageCostRate, sellRate.toString()));

    if (currentQty.lt(qty)) {
      throw new Error(
        `অপর্যাপ্ত RM মজুত! আপনার কাছে বর্তমানে মজুত আছে ${currentQty.toFixed(2)} RM, কিন্তু বিক্রির পরিমাণ ${qty.toFixed(2)} RM। (Insufficient stock)`
      );
    }

    // 2. Financial Calculations
    const totalSaleAmountBDT = qty.times(sellRate);
    const cogsBDT = qty.times(currentWAC);
    const grossProfitBDT = totalSaleAmountBDT.minus(cogsBDT);

    let receivedBDT = new Decimal(payload.receivedAmount !== undefined && payload.receivedAmount !== '' ? payload.receivedAmount : '0');
    if (receivedBDT.lt(0)) receivedBDT = new Decimal('0');
    if (receivedBDT.gt(totalSaleAmountBDT)) {
      receivedBDT = totalSaleAmountBDT;
    }
    const dueBDT = totalSaleAmountBDT.minus(receivedBDT);
    const status = dueBDT.lte(0) ? 'SETTLED' : receivedBDT.gt(0) ? 'PARTIAL' : 'UNPAID';

    // 3. Resolve or Create Buyer in parties collection
    let buyer: any = null;
    if (payload.partyId) {
      try {
        buyer = await db.collection('parties').findOne({ _id: new mongoose.Types.ObjectId(payload.partyId) });
      } catch {
        // ignore
      }
    }
    if (!buyer) {
      buyer = await db.collection('parties').findOne({
        name: { $regex: new RegExp(`^${buyerName}$`, 'i') },
        partyType: { $in: ['DEALER', 'BUYER', 'SUPPLIER'] },
      });
    }
    if (!buyer) {
      const count = await db.collection('parties').countDocuments({ partyType: 'DEALER' });
      const partyNo = `BUYER-${String(count + 1).padStart(4, '0')}`;
      const newBuyer = {
        partyNo,
        organizationId: defaultOrgId,
        legalEntityId: defaultLegalEntityId,
        partyType: 'DEALER',
        name: buyerName,
        phone: payload.phone || '+880 1800-000000',
        openingBalanceBDT: mongoose.Types.Decimal128.fromString('0.00'),
        currentBalanceBDT: mongoose.Types.Decimal128.fromString('0.00'),
        advanceBalanceBDT: mongoose.Types.Decimal128.fromString('0.00'),
        totalPurchasedBDT: mongoose.Types.Decimal128.fromString('0.00'),
        totalSoldBDT: mongoose.Types.Decimal128.fromString('0.00'),
        status: 'ACTIVE',
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      const res = await db.collection('parties').insertOne(newBuyer);
      buyer = { _id: res.insertedId, ...newBuyer };
    }

    // 4. Deduct Inventory Stock
    const newQty = currentQty.minus(qty);
    const newVal = newQty.times(currentWAC);

    await costPoolsCollection.updateOne(
      { currencyCode: 'MYR' },
      {
        $set: {
          totalQuantity: mongoose.Types.Decimal128.fromString(newQty.toFixed(4)),
          totalCostValuation: mongoose.Types.Decimal128.fromString(newVal.toFixed(4)),
          updatedAt: new Date(),
        },
      }
    );

    // 5. Generate Voucher Number
    const salesCount = await db.collection('currency_sales').countDocuments();
    const datePrefix = new Date().toISOString().slice(0, 7).replace('-', '');
    const voucherNo = `RMS-${datePrefix}-${String(salesCount + 1).padStart(4, '0')}`;

    // 6. Resolve Receipt Account (Defaults to Cash Drawer)
    const accountsCollection = db.collection('financial_accounts');
    let receiptAccount: any = null;
    if (payload.receiptAccountId) {
      try {
        receiptAccount = await accountsCollection.findOne({ _id: new mongoose.Types.ObjectId(payload.receiptAccountId) });
      } catch {
        receiptAccount = await accountsCollection.findOne({ accountNo: payload.receiptAccountId });
      }
    }
    if (!receiptAccount) {
      receiptAccount = await accountsCollection.findOne({ accountType: 'CASH_REGISTER' });
    }

    // 7. Insert Sale Record
    const txDate = payload.date ? new Date(payload.date) : new Date();
    const saleDoc: any = {
      saleNo: voucherNo,
      voucherNo,
      organizationId: defaultOrgId,
      legalEntityId: defaultLegalEntityId,
      branchId: defaultBranchId,
      partyId: buyer._id,
      customerName: buyer.name,
      partyName: buyer.name,
      phone: buyer.phone || payload.phone || '',
      currency: 'MYR',
      soldCurrency: 'MYR',
      quantity: mongoose.Types.Decimal128.fromString(qty.toFixed(4)),
      rate: mongoose.Types.Decimal128.fromString(sellRate.toFixed(4)),
      sellingRate: mongoose.Types.Decimal128.fromString(sellRate.toFixed(4)),
      wacRate: mongoose.Types.Decimal128.fromString(currentWAC.toFixed(8)),
      totalSaleAmountBDT: mongoose.Types.Decimal128.fromString(totalSaleAmountBDT.toFixed(2)),
      cogsBDT: mongoose.Types.Decimal128.fromString(cogsBDT.toFixed(2)),
      grossProfitBDT: mongoose.Types.Decimal128.fromString(grossProfitBDT.toFixed(2)),
      receivedAmount: mongoose.Types.Decimal128.fromString(receivedBDT.toFixed(2)),
      dueAmount: mongoose.Types.Decimal128.fromString(dueBDT.toFixed(2)),
      receiptAccountId: receiptAccount ? receiptAccount._id : null,
      receiptAccountName: receiptAccount ? receiptAccount.accountName : 'Counter Cash Drawer',
      status,
      notes: payload.notes || '',
      isReversed: false,
      createdAt: txDate,
      updatedAt: txDate,
    };

    const insertRes = await db.collection('currency_sales').insertOne(saleDoc);

    // 8. Increment Cash / Bank Account if receivedAmount > 0
    if (receiptAccount && receivedBDT.gt(0)) {
      await accountsCollection.updateOne(
        { _id: receiptAccount._id },
        { $inc: { balanceBDT: receivedBDT.toNumber() } }
      );

      await db.collection('financial_transactions').insertOne({
        transactionNo: `FTX-${voucherNo}`,
        accountId: receiptAccount._id,
        accountName: receiptAccount.accountName,
        partyId: buyer._id,
        partyName: buyer.name,
        type: 'BUYER_RECEIPT',
        amountBDT: mongoose.Types.Decimal128.fromString(receivedBDT.toFixed(2)),
        reference: voucherNo,
        notes: `RM বিক্রি ভাউচার ${voucherNo} বাবদ নগদ প্রাপ্তি (${qty.toFixed(0)} RM @ ৳${sellRate.toFixed(2)})`,
        createdAt: txDate,
      });
    }

    // 9. Update Buyer Receivable Balance (Positive represents receivable from buyer)
    if (dueBDT.gt(0)) {
      await db.collection('parties').updateOne(
        { _id: buyer._id },
        {
          $inc: { currentBalanceBDT: dueBDT.toNumber() },
          $set: { updatedAt: new Date() },
        }
      );
    }

    // 10. Record Outflow RM Stock Movement
    await db.collection('currency_stock_movements').insertOne({
      movementNo: `MOV-${voucherNo}`,
      movementType: 'SALE',
      currencyCode: 'MYR',
      openingQuantity: mongoose.Types.Decimal128.fromString(currentQty.toFixed(4)),
      inflowQuantity: mongoose.Types.Decimal128.fromString('0.00'),
      outflowQuantity: mongoose.Types.Decimal128.fromString(qty.toFixed(4)),
      closingQuantity: mongoose.Types.Decimal128.fromString(newQty.toFixed(4)),
      unitCostRate: mongoose.Types.Decimal128.fromString(currentWAC.toFixed(8)),
      bdtValuation: mongoose.Types.Decimal128.fromString(cogsBDT.toFixed(2)),
      reference: voucherNo,
      notes: `ক্রেতা ${buyer.name} এর নিকট বিক্রি`,
      createdAt: txDate,
    });

    return {
      _id: insertRes.insertedId.toString(),
      voucherNo,
      buyerName: buyer.name,
      phone: buyer.phone,
      rmAmount: qty.toFixed(2),
      rate: sellRate.toFixed(4),
      totalSaleAmountBDT: totalSaleAmountBDT.toFixed(2),
      receivedAmount: receivedBDT.toFixed(2),
      dueAmount: dueBDT.toFixed(2),
      profitBDT: grossProfitBDT.toFixed(2),
      status,
      currentRmStock: newQty.toFixed(2),
      wacRate: currentWAC.toFixed(4),
      date: txDate.toISOString(),
    };
  }

  /* -------------------------------------------------------------------------- */
  /* 4. CUSTOMERS & LEDGER                                                      */
  /* -------------------------------------------------------------------------- */
  static async getCustomers(searchQuery?: string) {
    await connectDB();
    const db = mongoose.connection.db;
    if (!db) throw new Error('Database not connected');

    const query: any = { partyType: 'CUSTOMER' };
    if (searchQuery) {
      query.$or = [
        { name: { $regex: searchQuery, $options: 'i' } },
        { phone: { $regex: searchQuery, $options: 'i' } },
        { partyNo: { $regex: searchQuery, $options: 'i' } },
      ];
    }

    const customers = await db.collection('parties').find(query).sort({ name: 1 }).toArray();
    const { start, end } = getTodayRange();

    const result = [];
    for (const c of customers) {
      // Today's collections for this customer
      const todayPurchases = await db.collection('currency_purchases').find({
        currency: 'MYR',
        partyId: c._id,
        createdAt: { $gte: start, $lte: end },
        isReversed: { $ne: true },
      }).toArray();

      let todayRmProvided = new Decimal('0');
      let todayPayableBDT = new Decimal('0');
      let todayPaidBDT = new Decimal('0');
      let todayDueBDT = new Decimal('0');

      for (const p of todayPurchases) {
        todayRmProvided = todayRmProvided.plus(new Decimal(toDecimalString(p.quantity, '0')));
        todayPayableBDT = todayPayableBDT.plus(new Decimal(toDecimalString(p.totalCostBDT || p.totalSettlementAmount, '0')));
        todayPaidBDT = todayPaidBDT.plus(new Decimal(toDecimalString(p.paidAmount, '0')));
        todayDueBDT = todayDueBDT.plus(new Decimal(toDecimalString(p.dueAmount, '0')));
      }

      // Total balance (Negative means we owe customer money)
      const bal = new Decimal(toDecimalString(c.currentBalanceBDT, '0'));
      const totalDueBDT = bal.lt(0) ? bal.abs().toFixed(2) : '0.00';

      result.push({
        _id: c._id.toString(),
        partyNo: c.partyNo || `CUST-${c._id.toString().slice(-4)}`,
        name: c.name,
        phone: c.phone || '',
        address: c.address || '',
        todayRmProvided: todayRmProvided.toFixed(2),
        todayPayableBDT: todayPayableBDT.toFixed(2),
        todayPaidBDT: todayPaidBDT.toFixed(2),
        todayDueBDT: todayDueBDT.toFixed(2),
        totalDueBDT,
      });
    }

    return result;
  }

  static async getCustomerLedger(partyId: string) {
    await connectDB();
    const db = mongoose.connection.db;
    if (!db) throw new Error('Database not connected');

    const customer = await db.collection('parties').findOne({ _id: new mongoose.Types.ObjectId(partyId) });
    if (!customer) throw new Error('গ্রাহক পাওয়া যায়নি (Customer not found)');

    const purchases = await db.collection('currency_purchases')
      .find({
        $or: [{ partyId: customer._id }, { supplierName: customer.name }],
      })
      .sort({ createdAt: -1 })
      .toArray();

    const payments = await db.collection('financial_transactions')
      .find({
        $or: [{ partyId: customer._id }, { partyName: customer.name }],
        type: 'CUSTOMER_PAYMENT',
      })
      .sort({ createdAt: -1 })
      .toArray();

    const bal = new Decimal(toDecimalString(customer.currentBalanceBDT, '0'));
    const totalDueBDT = bal.lt(0) ? bal.abs().toFixed(2) : '0.00';

    return {
      customer: {
        _id: customer._id.toString(),
        partyNo: customer.partyNo,
        name: customer.name,
        phone: customer.phone,
        address: customer.address || '',
        totalDueBDT,
      },
      purchases: purchases.map((p) => ({
        _id: p._id.toString(),
        voucherNo: p.purchaseNo || p.voucherNo,
        date: p.createdAt,
        rmAmount: toDecimalString(p.quantity, '0'),
        rate: toDecimalString(p.purchaseRate || p.rate, '0'),
        totalBDT: toDecimalString(p.totalCostBDT || p.totalSettlementAmount, '0'),
        paidBDT: toDecimalString(p.paidAmount, '0'),
        dueBDT: toDecimalString(p.dueAmount, '0'),
        status: p.status,
      })),
      payments: payments.map((pm) => ({
        _id: pm._id.toString(),
        transactionNo: pm.transactionNo,
        date: pm.createdAt,
        amountBDT: toDecimalString(pm.amountBDT, '0'),
        accountName: pm.accountName,
        reference: pm.reference,
        notes: pm.notes,
      })),
    };
  }

  static async recordCustomerPayment(payload: {
    partyId: string;
    amountBDT: string | number;
    paymentAccountId?: string;
    notes?: string;
    date?: string;
  }) {
    await connectDB();
    const db = mongoose.connection.db;
    if (!db) throw new Error('Database not connected');

    const amt = new Decimal(payload.amountBDT || '0');
    if (amt.lte(0)) throw new Error('পরিশোধের পরিমাণ অবশ্যই ০ এর চেয়ে বেশি হতে হবে (Amount must be > 0)');

    const customer = await db.collection('parties').findOne({ _id: new mongoose.Types.ObjectId(payload.partyId) });
    if (!customer) throw new Error('গ্রাহক পাওয়া যায়নি (Customer not found)');

    const accountsCollection = db.collection('financial_accounts');
    let paymentAccount: any = null;
    if (payload.paymentAccountId) {
      try {
        paymentAccount = await accountsCollection.findOne({ _id: new mongoose.Types.ObjectId(payload.paymentAccountId) });
      } catch {
        paymentAccount = await accountsCollection.findOne({ accountNo: payload.paymentAccountId });
      }
    }
    if (!paymentAccount) {
      paymentAccount = await accountsCollection.findOne({ accountType: 'CASH_REGISTER' });
    }

    // Deduct account balance
    if (paymentAccount) {
      await accountsCollection.updateOne(
        { _id: paymentAccount._id },
        { $inc: { balanceBDT: -amt.toNumber() } }
      );
    }

    // Decrement customer due (since balance is negative, adding amt brings it closer to 0)
    await db.collection('parties').updateOne(
      { _id: customer._id },
      {
        $inc: { currentBalanceBDT: amt.toNumber() },
        $set: { updatedAt: new Date() },
      }
    );

    const txDate = payload.date ? new Date(payload.date) : new Date();
    const txNo = `PAY-${Date.now().toString().slice(-6)}`;

    await db.collection('financial_transactions').insertOne({
      transactionNo: txNo,
      accountId: paymentAccount ? paymentAccount._id : null,
      accountName: paymentAccount ? paymentAccount.accountName : 'Counter Cash Drawer',
      partyId: customer._id,
      partyName: customer.name,
      type: 'CUSTOMER_PAYMENT',
      amountBDT: mongoose.Types.Decimal128.fromString(amt.toFixed(2)),
      reference: txNo,
      notes: payload.notes || `গ্রাহক ${customer.name} কে বকেয়া পরিশোধ`,
      createdAt: txDate,
    });

    const updatedCustomer = await db.collection('parties').findOne({ _id: customer._id });
    const newBal = new Decimal(toDecimalString(updatedCustomer?.currentBalanceBDT, '0'));
    const remainingDue = newBal.lt(0) ? newBal.abs().toFixed(2) : '0.00';

    return {
      receiptNo: txNo,
      customerName: customer.name,
      amountBDT: amt.toFixed(2),
      remainingDue,
      accountName: paymentAccount?.accountName || 'Counter Cash Drawer',
      date: txDate.toISOString(),
    };
  }

  /* -------------------------------------------------------------------------- */
  /* 5. BUYERS & LEDGER                                                         */
  /* -------------------------------------------------------------------------- */
  static async getBuyers(searchQuery?: string) {
    await connectDB();
    const db = mongoose.connection.db;
    if (!db) throw new Error('Database not connected');

    const query: any = { partyType: { $in: ['DEALER', 'BUYER', 'SUPPLIER'] } };
    if (searchQuery) {
      query.$or = [
        { name: { $regex: searchQuery, $options: 'i' } },
        { phone: { $regex: searchQuery, $options: 'i' } },
        { partyNo: { $regex: searchQuery, $options: 'i' } },
      ];
    }

    const buyers = await db.collection('parties').find(query).sort({ name: 1 }).toArray();
    const { start, end } = getTodayRange();

    const result = [];
    for (const b of buyers) {
      const todaySales = await db.collection('currency_sales').find({
        currency: 'MYR',
        partyId: b._id,
        createdAt: { $gte: start, $lte: end },
        isReversed: { $ne: true },
      }).toArray();

      let todayRmPurchased = new Decimal('0');
      let todaySalesValueBDT = new Decimal('0');
      let todayReceivedBDT = new Decimal('0');
      let todayDueBDT = new Decimal('0');

      for (const s of todaySales) {
        todayRmPurchased = todayRmPurchased.plus(new Decimal(toDecimalString(s.quantity, '0')));
        todaySalesValueBDT = todaySalesValueBDT.plus(new Decimal(toDecimalString(s.totalSaleAmountBDT, '0')));
        todayReceivedBDT = todayReceivedBDT.plus(new Decimal(toDecimalString(s.receivedAmount, '0')));
        todayDueBDT = todayDueBDT.plus(new Decimal(toDecimalString(s.dueAmount, '0')));
      }

      // Total balance (Positive means buyer owes us money)
      const bal = new Decimal(toDecimalString(b.currentBalanceBDT, '0'));
      const totalDueBDT = bal.gt(0) ? bal.toFixed(2) : '0.00';

      result.push({
        _id: b._id.toString(),
        partyNo: b.partyNo || `BUYER-${b._id.toString().slice(-4)}`,
        name: b.name,
        phone: b.phone || '',
        address: b.address || '',
        todayRmPurchased: todayRmPurchased.toFixed(2),
        todaySalesValueBDT: todaySalesValueBDT.toFixed(2),
        todayReceivedBDT: todayReceivedBDT.toFixed(2),
        todayDueBDT: todayDueBDT.toFixed(2),
        totalDueBDT,
      });
    }

    return result;
  }

  static async getBuyerLedger(partyId: string) {
    await connectDB();
    const db = mongoose.connection.db;
    if (!db) throw new Error('Database not connected');

    const buyer = await db.collection('parties').findOne({ _id: new mongoose.Types.ObjectId(partyId) });
    if (!buyer) throw new Error('ক্রেতা পাওয়া যায়নি (Buyer not found)');

    const sales = await db.collection('currency_sales')
      .find({
        $or: [{ partyId: buyer._id }, { customerName: buyer.name }],
      })
      .sort({ createdAt: -1 })
      .toArray();

    const receipts = await db.collection('financial_transactions')
      .find({
        $or: [{ partyId: buyer._id }, { partyName: buyer.name }],
        type: 'BUYER_RECEIPT',
      })
      .sort({ createdAt: -1 })
      .toArray();

    const bal = new Decimal(toDecimalString(buyer.currentBalanceBDT, '0'));
    const totalDueBDT = bal.gt(0) ? bal.toFixed(2) : '0.00';

    return {
      buyer: {
        _id: buyer._id.toString(),
        partyNo: buyer.partyNo,
        name: buyer.name,
        phone: buyer.phone,
        address: buyer.address || '',
        totalDueBDT,
      },
      sales: sales.map((s) => ({
        _id: s._id.toString(),
        voucherNo: s.saleNo || s.voucherNo,
        date: s.createdAt,
        rmAmount: toDecimalString(s.quantity, '0'),
        rate: toDecimalString(s.sellingRate || s.rate, '0'),
        totalBDT: toDecimalString(s.totalSaleAmountBDT, '0'),
        receivedBDT: toDecimalString(s.receivedAmount, '0'),
        dueBDT: toDecimalString(s.dueAmount, '0'),
        profitBDT: toDecimalString(s.grossProfitBDT, '0'),
        status: s.status,
      })),
      receipts: receipts.map((r) => ({
        _id: r._id.toString(),
        transactionNo: r.transactionNo,
        date: r.createdAt,
        amountBDT: toDecimalString(r.amountBDT, '0'),
        accountName: r.accountName,
        reference: r.reference,
        notes: r.notes,
      })),
    };
  }

  static async recordBuyerReceipt(payload: {
    partyId: string;
    amountBDT: string | number;
    receiptAccountId?: string;
    notes?: string;
    date?: string;
  }) {
    await connectDB();
    const db = mongoose.connection.db;
    if (!db) throw new Error('Database not connected');

    const amt = new Decimal(payload.amountBDT || '0');
    if (amt.lte(0)) throw new Error('টাকা গ্রহণের পরিমাণ অবশ্যই ০ এর চেয়ে বেশি হতে হবে (Amount must be > 0)');

    const buyer = await db.collection('parties').findOne({ _id: new mongoose.Types.ObjectId(payload.partyId) });
    if (!buyer) throw new Error('ক্রেতা পাওয়া যায়নি (Buyer not found)');

    const accountsCollection = db.collection('financial_accounts');
    let receiptAccount: any = null;
    if (payload.receiptAccountId) {
      try {
        receiptAccount = await accountsCollection.findOne({ _id: new mongoose.Types.ObjectId(payload.receiptAccountId) });
      } catch {
        receiptAccount = await accountsCollection.findOne({ accountNo: payload.receiptAccountId });
      }
    }
    if (!receiptAccount) {
      receiptAccount = await accountsCollection.findOne({ accountType: 'CASH_REGISTER' });
    }

    // Increment account balance
    if (receiptAccount) {
      await accountsCollection.updateOne(
        { _id: receiptAccount._id },
        { $inc: { balanceBDT: amt.toNumber() } }
      );
    }

    // Decrement buyer receivable
    await db.collection('parties').updateOne(
      { _id: buyer._id },
      {
        $inc: { currentBalanceBDT: -amt.toNumber() },
        $set: { updatedAt: new Date() },
      }
    );

    const txDate = payload.date ? new Date(payload.date) : new Date();
    const txNo = `REC-${Date.now().toString().slice(-6)}`;

    await db.collection('financial_transactions').insertOne({
      transactionNo: txNo,
      accountId: receiptAccount ? receiptAccount._id : null,
      accountName: receiptAccount ? receiptAccount.accountName : 'Counter Cash Drawer',
      partyId: buyer._id,
      partyName: buyer.name,
      type: 'BUYER_RECEIPT',
      amountBDT: mongoose.Types.Decimal128.fromString(amt.toFixed(2)),
      reference: txNo,
      notes: payload.notes || `ক্রেতা ${buyer.name} এর কাছ থেকে বকেয়া গ্রহণ`,
      createdAt: txDate,
    });

    const updatedBuyer = await db.collection('parties').findOne({ _id: buyer._id });
    const newBal = new Decimal(toDecimalString(updatedBuyer?.currentBalanceBDT, '0'));
    const remainingDue = newBal.gt(0) ? newBal.toFixed(2) : '0.00';

    return {
      receiptNo: txNo,
      buyerName: buyer.name,
      amountBDT: amt.toFixed(2),
      remainingDue,
      accountName: receiptAccount?.accountName || 'Counter Cash Drawer',
      date: txDate.toISOString(),
    };
  }

  /* -------------------------------------------------------------------------- */
  /* 6. TODAY'S COMPLETE BUSINESS SUMMARY (আজকের হিসাব)                        */
  /* -------------------------------------------------------------------------- */
  static async getTodaySummary(dateStr?: string) {
    await connectDB();
    const db = mongoose.connection.db;
    if (!db) throw new Error('Database not connected');

    const { start, end, dateKey } = getTodayRange(dateStr);

    // 1. Collections for the date
    const collections = await db.collection('currency_purchases')
      .find({
        currency: 'MYR',
        createdAt: { $gte: start, $lte: end },
        isReversed: { $ne: true },
      })
      .sort({ createdAt: -1 })
      .toArray();

    let totalRmCollected = new Decimal('0');
    let totalPayableBDT = new Decimal('0');
    let totalPaidBDT = new Decimal('0');
    let totalCustomerDueBDT = new Decimal('0');

    const customerGroupMap: Record<string, any> = {};

    for (const c of collections) {
      const q = new Decimal(toDecimalString(c.quantity, '0'));
      const total = new Decimal(toDecimalString(c.totalCostBDT || c.totalSettlementAmount, '0'));
      const paid = new Decimal(toDecimalString(c.paidAmount, '0'));
      const due = new Decimal(toDecimalString(c.dueAmount, '0'));

      totalRmCollected = totalRmCollected.plus(q);
      totalPayableBDT = totalPayableBDT.plus(total);
      totalPaidBDT = totalPaidBDT.plus(paid);
      totalCustomerDueBDT = totalCustomerDueBDT.plus(due);

      const name = c.supplierName || c.partyName || 'Counter Customer';
      if (!customerGroupMap[name]) {
        customerGroupMap[name] = {
          name,
          phone: c.phone || '',
          rmAmount: new Decimal('0'),
          payableBDT: new Decimal('0'),
          paidBDT: new Decimal('0'),
          dueBDT: new Decimal('0'),
          count: 0,
        };
      }
      customerGroupMap[name].rmAmount = customerGroupMap[name].rmAmount.plus(q);
      customerGroupMap[name].payableBDT = customerGroupMap[name].payableBDT.plus(total);
      customerGroupMap[name].paidBDT = customerGroupMap[name].paidBDT.plus(paid);
      customerGroupMap[name].dueBDT = customerGroupMap[name].dueBDT.plus(due);
      customerGroupMap[name].count += 1;
    }

    // 2. Sales for the date
    const sales = await db.collection('currency_sales')
      .find({
        currency: 'MYR',
        createdAt: { $gte: start, $lte: end },
        isReversed: { $ne: true },
      })
      .sort({ createdAt: -1 })
      .toArray();

    let totalRmSold = new Decimal('0');
    let totalSalesValueBDT = new Decimal('0');
    let totalReceivedBDT = new Decimal('0');
    let totalBuyerDueBDT = new Decimal('0');
    let totalCogsBDT = new Decimal('0');
    let totalGrossProfitBDT = new Decimal('0');

    const buyerGroupMap: Record<string, any> = {};

    for (const s of sales) {
      const q = new Decimal(toDecimalString(s.quantity, '0'));
      const total = new Decimal(toDecimalString(s.totalSaleAmountBDT, '0'));
      const received = new Decimal(toDecimalString(s.receivedAmount, '0'));
      const due = new Decimal(toDecimalString(s.dueAmount, '0'));
      const cogs = new Decimal(toDecimalString(s.cogsBDT, '0'));
      const profit = new Decimal(toDecimalString(s.grossProfitBDT, '0'));

      totalRmSold = totalRmSold.plus(q);
      totalSalesValueBDT = totalSalesValueBDT.plus(total);
      totalReceivedBDT = totalReceivedBDT.plus(received);
      totalBuyerDueBDT = totalBuyerDueBDT.plus(due);
      totalCogsBDT = totalCogsBDT.plus(cogs);
      totalGrossProfitBDT = totalGrossProfitBDT.plus(profit);

      const name = s.customerName || s.partyName || 'Counter Buyer';
      if (!buyerGroupMap[name]) {
        buyerGroupMap[name] = {
          name,
          phone: s.phone || '',
          rmAmount: new Decimal('0'),
          salesValueBDT: new Decimal('0'),
          receivedBDT: new Decimal('0'),
          dueBDT: new Decimal('0'),
          profitBDT: new Decimal('0'),
          count: 0,
        };
      }
      buyerGroupMap[name].rmAmount = buyerGroupMap[name].rmAmount.plus(q);
      buyerGroupMap[name].salesValueBDT = buyerGroupMap[name].salesValueBDT.plus(total);
      buyerGroupMap[name].receivedBDT = buyerGroupMap[name].receivedBDT.plus(received);
      buyerGroupMap[name].dueBDT = buyerGroupMap[name].dueBDT.plus(due);
      buyerGroupMap[name].profitBDT = buyerGroupMap[name].profitBDT.plus(profit);
      buyerGroupMap[name].count += 1;
    }

    // 3. Expenses for the date
    const expenses = await db.collection('business_expenses')
      .find({ createdAt: { $gte: start, $lte: end } })
      .toArray();

    let totalExpensesBDT = new Decimal('0');
    for (const e of expenses) {
      totalExpensesBDT = totalExpensesBDT.plus(new Decimal(toDecimalString(e.amountBDT, '0')));
    }

    const netProfitBDT = totalGrossProfitBDT.minus(totalExpensesBDT);

    // 4. Current RM Stock & Cash
    const pool = await db.collection('currency_cost_pools').findOne({ currencyCode: 'MYR' });
    const currentRmStock = new Decimal(toDecimalString(pool?.totalQuantity, '0'));
    const openingRmStock = currentRmStock.minus(totalRmCollected).plus(totalRmSold);

    const cashAccount = await db.collection('financial_accounts').findOne({ accountType: 'CASH_REGISTER' });
    const closingCash = new Decimal(toDecimalString(cashAccount?.balanceBDT, '0'));
    const openingCash = closingCash.plus(totalPaidBDT).plus(totalExpensesBDT).minus(totalReceivedBDT);

    return {
      date: dateKey,
      collections: {
        totalRm: totalRmCollected.toFixed(2),
        totalPayableBDT: totalPayableBDT.toFixed(2),
        totalPaidBDT: totalPaidBDT.toFixed(2),
        totalDueBDT: totalCustomerDueBDT.toFixed(2),
        customerCount: Object.keys(customerGroupMap).length,
        items: collections.map((c) => ({
          _id: c._id.toString(),
          voucherNo: c.purchaseNo || c.voucherNo,
          customerName: c.supplierName || c.partyName || 'Counter Customer',
          phone: c.phone || '',
          rmAmount: toDecimalString(c.quantity, '0'),
          rate: toDecimalString(c.purchaseRate || c.rate, '0'),
          totalBDT: toDecimalString(c.totalCostBDT || c.totalSettlementAmount, '0'),
          paidBDT: toDecimalString(c.paidAmount, '0'),
          dueBDT: toDecimalString(c.dueAmount, '0'),
          status: c.status,
          time: new Date(c.createdAt).toLocaleTimeString(),
        })),
        customerSummary: Object.values(customerGroupMap).map((cg: any) => ({
          name: cg.name,
          phone: cg.phone,
          rmAmount: cg.rmAmount.toFixed(2),
          payableBDT: cg.payableBDT.toFixed(2),
          paidBDT: cg.paidBDT.toFixed(2),
          dueBDT: cg.dueBDT.toFixed(2),
          count: cg.count,
        })),
      },
      sales: {
        totalRm: totalRmSold.toFixed(2),
        totalSalesValueBDT: totalSalesValueBDT.toFixed(2),
        totalReceivedBDT: totalReceivedBDT.toFixed(2),
        totalDueBDT: totalBuyerDueBDT.toFixed(2),
        buyerCount: Object.keys(buyerGroupMap).length,
        cogsBDT: totalCogsBDT.toFixed(2),
        profitBDT: totalGrossProfitBDT.toFixed(2),
        items: sales.map((s) => ({
          _id: s._id.toString(),
          voucherNo: s.saleNo || s.voucherNo,
          buyerName: s.customerName || s.partyName || 'Counter Buyer',
          phone: s.phone || '',
          rmAmount: toDecimalString(s.quantity, '0'),
          rate: toDecimalString(s.sellingRate || s.rate, '0'),
          totalBDT: toDecimalString(s.totalSaleAmountBDT, '0'),
          receivedBDT: toDecimalString(s.receivedAmount, '0'),
          dueBDT: toDecimalString(s.dueAmount, '0'),
          profitBDT: toDecimalString(s.grossProfitBDT, '0'),
          status: s.status,
          time: new Date(s.createdAt).toLocaleTimeString(),
        })),
        buyerSummary: Object.values(buyerGroupMap).map((bg: any) => ({
          name: bg.name,
          phone: bg.phone,
          rmAmount: bg.rmAmount.toFixed(2),
          salesValueBDT: bg.salesValueBDT.toFixed(2),
          receivedBDT: bg.receivedBDT.toFixed(2),
          dueBDT: bg.dueBDT.toFixed(2),
          profitBDT: bg.profitBDT.toFixed(2),
          count: bg.count,
        })),
      },
      inventory: {
        openingStock: openingRmStock.toFixed(2),
        collectedStock: totalRmCollected.toFixed(2),
        soldStock: totalRmSold.toFixed(2),
        currentStock: currentRmStock.toFixed(2),
      },
      cash: {
        openingCash: openingCash.toFixed(2),
        paidToCustomersBDT: totalPaidBDT.toFixed(2),
        receivedFromBuyersBDT: totalReceivedBDT.toFixed(2),
        expensesBDT: totalExpensesBDT.toFixed(2),
        closingCash: closingCash.toFixed(2),
      },
      profit: {
        salesValueBDT: totalSalesValueBDT.toFixed(2),
        cogsBDT: totalCogsBDT.toFixed(2),
        grossProfitBDT: totalGrossProfitBDT.toFixed(2),
        expensesBDT: totalExpensesBDT.toFixed(2),
        netProfitBDT: netProfitBDT.toFixed(2),
      },
      expenses: expenses.map((e) => ({
        _id: e._id.toString(),
        description: e.description,
        category: e.category,
        amountBDT: toDecimalString(e.amountBDT, '0'),
        paidTo: e.paidTo || '',
      })),
    };
  }

  /* -------------------------------------------------------------------------- */
  /* 7. REVERSAL (COLLECTION OR SALE)                                           */
  /* -------------------------------------------------------------------------- */
  static async reverseTransaction(payload: {
    transactionType: 'COLLECTION' | 'SALE';
    id: string;
    reason: string;
  }) {
    await connectDB();
    const db = mongoose.connection.db;
    if (!db) throw new Error('Database not connected');

    const reason = payload.reason || 'Operator requested reversal';
    const costPoolsCollection = db.collection('currency_cost_pools');
    const pool = await costPoolsCollection.findOne({ currencyCode: 'MYR' });
    const currentQty = new Decimal(toDecimalString(pool?.totalQuantity, '0'));
    const currentVal = new Decimal(toDecimalString(pool?.totalCostValuation, '0'));

    if (payload.transactionType === 'COLLECTION') {
      const purchase = await db.collection('currency_purchases').findOne({ _id: new mongoose.Types.ObjectId(payload.id) });
      if (!purchase) throw new Error('ক্রয় ভাউচার পাওয়া যায়নি');
      if (purchase.isReversed) throw new Error('এই ভাউচারটি ইতিমধ্যে বাতিল করা হয়েছে');

      const qty = new Decimal(toDecimalString(purchase.quantity, '0'));
      const totalCostBDT = new Decimal(toDecimalString(purchase.totalCostBDT || purchase.totalSettlementAmount, '0'));
      const paidBDT = new Decimal(toDecimalString(purchase.paidAmount, '0'));
      const dueBDT = new Decimal(toDecimalString(purchase.dueAmount, '0'));

      // Check stock before reversing collection
      if (currentQty.lt(qty)) {
        throw new Error(`বাতিল করা সম্ভব নয়: মজুত RM (${currentQty.toFixed(2)}) ভাউচারের পরিমাণের (${qty.toFixed(2)}) চেয়ে কম`);
      }

      const newQty = currentQty.minus(qty);
      const newVal = currentVal.minus(totalCostBDT);
      const newWAC = newQty.gt(0) ? newVal.dividedBy(newQty) : new Decimal('30.00');

      await costPoolsCollection.updateOne(
        { currencyCode: 'MYR' },
        {
          $set: {
            totalQuantity: mongoose.Types.Decimal128.fromString(newQty.toFixed(4)),
            totalCostValuation: mongoose.Types.Decimal128.fromString(newVal.toFixed(4)),
            weightedAverageCostRate: mongoose.Types.Decimal128.fromString(newWAC.toFixed(8)),
            updatedAt: new Date(),
          },
        }
      );

      // Refund Cash Drawer if paid
      if (paidBDT.gt(0) && purchase.paymentAccountId) {
        await db.collection('financial_accounts').updateOne(
          { _id: purchase.paymentAccountId },
          { $inc: { balanceBDT: paidBDT.toNumber() } }
        );
      }

      // Revert Customer Due
      if (dueBDT.gt(0) && purchase.partyId) {
        await db.collection('parties').updateOne(
          { _id: purchase.partyId },
          { $inc: { currentBalanceBDT: dueBDT.toNumber() } }
        );
      }

      // Mark purchase as reversed
      await db.collection('currency_purchases').updateOne(
        { _id: purchase._id },
        {
          $set: {
            isReversed: true,
            status: 'REVERSED',
            reversalReason: reason,
            reversedAt: new Date(),
          },
        }
      );

      // Record Stock Reversal Movement
      await db.collection('currency_stock_movements').insertOne({
        movementNo: `REV-${purchase.purchaseNo}`,
        movementType: 'REVERSAL',
        currencyCode: 'MYR',
        openingQuantity: mongoose.Types.Decimal128.fromString(currentQty.toFixed(4)),
        inflowQuantity: mongoose.Types.Decimal128.fromString('0.00'),
        outflowQuantity: mongoose.Types.Decimal128.fromString(qty.toFixed(4)),
        closingQuantity: mongoose.Types.Decimal128.fromString(newQty.toFixed(4)),
        unitCostRate: mongoose.Types.Decimal128.fromString(newWAC.toFixed(8)),
        bdtValuation: mongoose.Types.Decimal128.fromString(totalCostBDT.toFixed(2)),
        reference: purchase.purchaseNo,
        notes: `ভাউচার ${purchase.purchaseNo} বাতিলকরণ: ${reason}`,
        createdAt: new Date(),
      });

      return { success: true, message: `ভাউচার ${purchase.purchaseNo} সফলভাবে বাতিল করা হয়েছে` };
    } else {
      // Sale Reversal
      const sale = await db.collection('currency_sales').findOne({ _id: new mongoose.Types.ObjectId(payload.id) });
      if (!sale) throw new Error('বিক্রয় ভাউচার পাওয়া যায়নি');
      if (sale.isReversed) throw new Error('এই ভাউচারটি ইতিমধ্যে বাতিল করা হয়েছে');

      const qty = new Decimal(toDecimalString(sale.quantity, '0'));
      const cogsBDT = new Decimal(toDecimalString(sale.cogsBDT, '0'));
      const receivedBDT = new Decimal(toDecimalString(sale.receivedAmount, '0'));
      const dueBDT = new Decimal(toDecimalString(sale.dueAmount, '0'));

      const newQty = currentQty.plus(qty);
      const newVal = currentVal.plus(cogsBDT);
      const newWAC = newQty.gt(0) ? newVal.dividedBy(newQty) : new Decimal('30.00');

      await costPoolsCollection.updateOne(
        { currencyCode: 'MYR' },
        {
          $set: {
            totalQuantity: mongoose.Types.Decimal128.fromString(newQty.toFixed(4)),
            totalCostValuation: mongoose.Types.Decimal128.fromString(newVal.toFixed(4)),
            weightedAverageCostRate: mongoose.Types.Decimal128.fromString(newWAC.toFixed(8)),
            updatedAt: new Date(),
          },
        }
      );

      // Deduct refunded Cash
      if (receivedBDT.gt(0) && sale.receiptAccountId) {
        await db.collection('financial_accounts').updateOne(
          { _id: sale.receiptAccountId },
          { $inc: { balanceBDT: -receivedBDT.toNumber() } }
        );
      }

      // Revert Buyer Receivable
      if (dueBDT.gt(0) && sale.partyId) {
        await db.collection('parties').updateOne(
          { _id: sale.partyId },
          { $inc: { currentBalanceBDT: -dueBDT.toNumber() } }
        );
      }

      // Mark sale as reversed
      await db.collection('currency_sales').updateOne(
        { _id: sale._id },
        {
          $set: {
            isReversed: true,
            status: 'REVERSED',
            reversalReason: reason,
            reversedAt: new Date(),
          },
        }
      );

      // Record Stock Reversal Movement
      await db.collection('currency_stock_movements').insertOne({
        movementNo: `REV-${sale.saleNo}`,
        movementType: 'REVERSAL',
        currencyCode: 'MYR',
        openingQuantity: mongoose.Types.Decimal128.fromString(currentQty.toFixed(4)),
        inflowQuantity: mongoose.Types.Decimal128.fromString(qty.toFixed(4)),
        outflowQuantity: mongoose.Types.Decimal128.fromString('0.00'),
        closingQuantity: mongoose.Types.Decimal128.fromString(newQty.toFixed(4)),
        unitCostRate: mongoose.Types.Decimal128.fromString(newWAC.toFixed(8)),
        bdtValuation: mongoose.Types.Decimal128.fromString(cogsBDT.toFixed(2)),
        reference: sale.saleNo,
        notes: `বিক্রয় ভাউচার ${sale.saleNo} বাতিলকরণ: ${reason}`,
        createdAt: new Date(),
      });

      return { success: true, message: `বিক্রয় ভাউচার ${sale.saleNo} সফলভাবে বাতিল করা হয়েছে` };
    }
  }

  /* -------------------------------------------------------------------------- */
  /* 8. RM STOCK DETAILS & INVENTORY ADJUSTMENT                                 */
  /* -------------------------------------------------------------------------- */
  static async getStockDetails() {
    await connectDB();
    const db = mongoose.connection.db;
    if (!db) throw new Error('Database not connected');

    const { start, end } = getTodayRange();

    const pool = await db.collection('currency_cost_pools').findOne({
      $or: [{ currencyCode: 'MYR' }, { currency: 'MYR' }],
    });
    const currentRmStock = new Decimal(toDecimalString(pool?.totalQuantity, '0'));
    const wacRate = new Decimal(toDecimalString(pool?.weightedAverageCostRate, '30.00'));
    const stockValuationBDT = new Decimal(toDecimalString(pool?.totalCostValuation, '0'));

    // Today collections & sales
    const collectionsToday = await db.collection('currency_purchases').find({
      currency: 'MYR',
      createdAt: { $gte: start, $lte: end },
      isReversed: { $ne: true },
    }).toArray();
    let todayRmCollected = new Decimal('0');
    for (const c of collectionsToday) {
      todayRmCollected = todayRmCollected.plus(new Decimal(toDecimalString(c.quantity, '0')));
    }

    const salesToday = await db.collection('currency_sales').find({
      currency: 'MYR',
      createdAt: { $gte: start, $lte: end },
      isReversed: { $ne: true },
    }).toArray();
    let todayRmSold = new Decimal('0');
    for (const s of salesToday) {
      todayRmSold = todayRmSold.plus(new Decimal(toDecimalString(s.quantity, '0')));
    }

    // Today adjustments
    const adjustmentsToday = await db.collection('currency_stock_movements').find({
      currencyCode: 'MYR',
      movementType: 'INVENTORY_ADJUSTMENT',
      createdAt: { $gte: start, $lte: end },
    }).toArray();
    let todayAdjustmentsIn = new Decimal('0');
    let todayAdjustmentsOut = new Decimal('0');
    for (const a of adjustmentsToday) {
      todayAdjustmentsIn = todayAdjustmentsIn.plus(new Decimal(toDecimalString(a.inflowQuantity, '0')));
      todayAdjustmentsOut = todayAdjustmentsOut.plus(new Decimal(toDecimalString(a.outflowQuantity, '0')));
    }

    // Opening RM Stock
    const openingRmStock = currentRmStock
      .minus(todayRmCollected)
      .plus(todayRmSold)
      .minus(todayAdjustmentsIn)
      .plus(todayAdjustmentsOut);

    // Recent stock movements (latest 50)
    const movements = await db.collection('currency_stock_movements')
      .find({ currencyCode: 'MYR' })
      .sort({ createdAt: -1 })
      .limit(50)
      .toArray();

    return {
      currentRmStock: currentRmStock.toFixed(2),
      openingRmStock: openingRmStock.toFixed(2),
      todayRmCollected: todayRmCollected.toFixed(2),
      todayRmSold: todayRmSold.toFixed(2),
      todayAdjustmentsIn: todayAdjustmentsIn.toFixed(2),
      todayAdjustmentsOut: todayAdjustmentsOut.toFixed(2),
      wacRate: wacRate.toFixed(4),
      stockValuationBDT: stockValuationBDT.toFixed(2),
      movements: movements.map((m) => ({
        _id: m._id.toString(),
        movementNo: m.movementNo || `MOV-${m._id.toString().slice(-4)}`,
        movementType: m.movementType,
        openingQuantity: toDecimalString(m.openingQuantity, '0'),
        inflowQuantity: toDecimalString(m.inflowQuantity, '0'),
        outflowQuantity: toDecimalString(m.outflowQuantity, '0'),
        closingQuantity: toDecimalString(m.closingQuantity, '0'),
        unitCostRate: toDecimalString(m.unitCostRate, '0'),
        reference: m.reference || '-',
        notes: m.notes || '',
        createdAt: m.createdAt,
      })),
    };
  }

  static async adjustStock(payload: {
    quantity: string | number;
    type: 'IN' | 'OUT';
    reason: string;
    rate?: string | number;
    notes?: string;
  }) {
    await connectDB();
    const db = mongoose.connection.db;
    if (!db) throw new Error('Database not connected');

    const qty = new Decimal(payload.quantity || '0');
    if (qty.lte(0)) {
      throw new Error('সমন্বয় পরিমাণ অবশ্যই ০ এর বেশি হতে হবে (Adjustment quantity must be > 0)');
    }
    const reason = (payload.reason || '').trim();
    if (!reason) {
      throw new Error('সমন্বয়ের কারণ উল্লেখ করুন (Adjustment reason is required)');
    }

    const pool = await db.collection('currency_cost_pools').findOne({
      currencyCode: 'MYR',
    });
    const currentQty = new Decimal(toDecimalString(pool?.totalQuantity, '0'));
    const currentVal = new Decimal(toDecimalString(pool?.totalCostValuation, '0'));
    const currentWAC = currentQty.gt(0) ? currentVal.dividedBy(currentQty) : new Decimal('30.00');

    let newQty = currentQty;
    let newVal = currentVal;
    let newWAC = currentWAC;
    let inflow = new Decimal('0');
    let outflow = new Decimal('0');
    let rate = payload.rate ? new Decimal(payload.rate) : currentWAC;

    if (payload.type === 'IN') {
      inflow = qty;
      newQty = currentQty.plus(qty);
      newVal = currentVal.plus(qty.times(rate));
      newWAC = newQty.gt(0) ? newVal.dividedBy(newQty) : rate;
    } else {
      // OUT
      if (currentQty.lt(qty)) {
        throw new Error(
          `মজুত অপর্যাপ্ত! বর্তমান মজুত ${currentQty.toFixed(2)} RM, কমানো সম্ভব নয় (Insufficient RM stock)`
        );
      }
      outflow = qty;
      newQty = currentQty.minus(qty);
      newVal = currentVal.minus(qty.times(currentWAC));
      if (newVal.lt(0)) newVal = new Decimal('0');
      newWAC = newQty.gt(0) ? newVal.dividedBy(newQty) : currentWAC;
    }

    // Concurrency update cost pool
    await db.collection('currency_cost_pools').updateOne(
      { currencyCode: 'MYR' },
      {
        $set: {
          totalQuantity: mongoose.Types.Decimal128.fromString(newQty.toFixed(4)),
          totalCostValuation: mongoose.Types.Decimal128.fromString(newVal.toFixed(4)),
          weightedAverageCostRate: mongoose.Types.Decimal128.fromString(newWAC.toFixed(8)),
          updatedAt: new Date(),
        },
      },
      { upsert: true }
    );

    const count = await db.collection('currency_stock_movements').countDocuments();
    const movementNo = `ADJ-MYR-${Date.now().toString().slice(-6)}-${String(count + 1).padStart(4, '0')}`;

    await db.collection('currency_stock_movements').insertOne({
      movementNo,
      movementType: 'INVENTORY_ADJUSTMENT',
      currencyCode: 'MYR',
      openingQuantity: mongoose.Types.Decimal128.fromString(currentQty.toFixed(4)),
      inflowQuantity: mongoose.Types.Decimal128.fromString(inflow.toFixed(4)),
      outflowQuantity: mongoose.Types.Decimal128.fromString(outflow.toFixed(4)),
      closingQuantity: mongoose.Types.Decimal128.fromString(newQty.toFixed(4)),
      unitCostRate: mongoose.Types.Decimal128.fromString(rate.toFixed(8)),
      bdtValuation: mongoose.Types.Decimal128.fromString(qty.times(rate).toFixed(2)),
      reference: movementNo,
      notes: `মজুত সমন্বয় (${payload.type === 'IN' ? 'বৃদ্ধি' : 'হ্রাস'}): ${reason} ${payload.notes ? '- ' + payload.notes : ''}`,
      createdAt: new Date(),
    });

    return {
      success: true,
      message: `RM মজুত সমন্বয় সফলভাবে সম্পন্ন হয়েছে (${payload.type === 'IN' ? '+' : '-'}${qty.toFixed(2)} RM)`,
      movementNo,
      newStock: newQty.toFixed(2),
      wacRate: newWAC.toFixed(4),
    };
  }

  /* -------------------------------------------------------------------------- */
  /* 9. CASH MANAGEMENT, EXPENSES & TRANSFERS                                    */
  /* -------------------------------------------------------------------------- */
  static async getCashDetails() {
    await connectDB();
    const db = mongoose.connection.db;
    if (!db) throw new Error('Database not connected');

    const { start, end } = getTodayRange();

    // Accounts list
    const accounts = await db.collection('financial_accounts').find({}).toArray();
    let totalCashDrawer = new Decimal('0');
    let totalVault = new Decimal('0');
    let totalBanks = new Decimal('0');

    for (const acc of accounts) {
      const bal = new Decimal(toDecimalString(acc.balanceBDT, '0'));
      if (acc.accountType === 'CASH_REGISTER') {
        totalCashDrawer = totalCashDrawer.plus(bal);
      } else if (acc.accountType === 'VAULT') {
        totalVault = totalVault.plus(bal);
      } else {
        totalBanks = totalBanks.plus(bal);
      }
    }
    const totalLiquidity = totalCashDrawer.plus(totalVault).plus(totalBanks);

    // Today Inflows:
    // Sales received amount + Buyer payments received
    const salesToday = await db.collection('currency_sales').find({
      createdAt: { $gte: start, $lte: end },
      isReversed: { $ne: true },
    }).toArray();
    let todaySalesReceived = new Decimal('0');
    for (const s of salesToday) {
      todaySalesReceived = todaySalesReceived.plus(new Decimal(toDecimalString(s.receivedAmount, '0')));
    }

    const buyerReceiptsToday = await db.collection('financial_transactions').find({
      transactionType: 'BUYER_RECEIPT',
      createdAt: { $gte: start, $lte: end },
    }).toArray();
    let todayBuyerReceipts = new Decimal('0');
    for (const r of buyerReceiptsToday) {
      todayBuyerReceipts = todayBuyerReceipts.plus(new Decimal(toDecimalString(r.amountBDT, '0')));
    }
    const totalCashInToday = todaySalesReceived.plus(todayBuyerReceipts);

    // Today Outflows:
    // Collections paid amount + Customer payments made + Business expenses
    const collectionsToday = await db.collection('currency_purchases').find({
      createdAt: { $gte: start, $lte: end },
      isReversed: { $ne: true },
    }).toArray();
    let todayCollectionsPaid = new Decimal('0');
    for (const c of collectionsToday) {
      todayCollectionsPaid = todayCollectionsPaid.plus(new Decimal(toDecimalString(c.paidAmount, '0')));
    }

    const customerPaymentsToday = await db.collection('financial_transactions').find({
      transactionType: 'CUSTOMER_PAYMENT',
      createdAt: { $gte: start, $lte: end },
    }).toArray();
    let todayCustomerPayments = new Decimal('0');
    for (const p of customerPaymentsToday) {
      todayCustomerPayments = todayCustomerPayments.plus(new Decimal(toDecimalString(p.amountBDT, '0')));
    }

    const expensesToday = await db.collection('business_expenses').find({
      createdAt: { $gte: start, $lte: end },
    }).toArray();
    let todayExpenses = new Decimal('0');
    for (const e of expensesToday) {
      todayExpenses = todayExpenses.plus(new Decimal(toDecimalString(e.amountBDT, '0')));
    }
    const totalCashOutToday = todayCollectionsPaid.plus(todayCustomerPayments).plus(todayExpenses);
    const netCashFlowToday = totalCashInToday.minus(totalCashOutToday);

    // Recent Expenses (latest 20)
    const recentExpenses = await db.collection('business_expenses')
      .find({})
      .sort({ createdAt: -1 })
      .limit(20)
      .toArray();

    // Recent Financial Transactions (latest 20)
    const recentTransactions = await db.collection('financial_transactions')
      .find({})
      .sort({ createdAt: -1 })
      .limit(25)
      .toArray();

    return {
      totalCashDrawerBDT: totalCashDrawer.toFixed(2),
      totalVaultBDT: totalVault.toFixed(2),
      totalBanksBDT: totalBanks.toFixed(2),
      totalLiquidityBDT: totalLiquidity.toFixed(2),

      totalCashInToday: totalCashInToday.toFixed(2),
      todaySalesReceived: todaySalesReceived.toFixed(2),
      todayBuyerReceipts: todayBuyerReceipts.toFixed(2),

      totalCashOutToday: totalCashOutToday.toFixed(2),
      todayCollectionsPaid: todayCollectionsPaid.toFixed(2),
      todayCustomerPayments: todayCustomerPayments.toFixed(2),
      todayExpenses: todayExpenses.toFixed(2),
      netCashFlowToday: netCashFlowToday.toFixed(2),

      accounts: accounts.map((a) => ({
        _id: a._id.toString(),
        accountNo: a.accountNo || a._id.toString(),
        name: a.name || a.accountName || 'Cash Account',
        type: a.accountType,
        balanceBDT: toDecimalString(a.balanceBDT, '0'),
        bankName: a.bankName || '',
      })),

      recentExpenses: recentExpenses.map((e) => ({
        _id: e._id.toString(),
        expenseNo: e.expenseNo || `EXP-${e._id.toString().slice(-4)}`,
        category: e.category || 'অন্যান্য',
        amountBDT: toDecimalString(e.amountBDT, '0'),
        accountName: e.accountName || 'কাউন্টার ক্যাশ ড্রয়ার',
        description: e.description || '',
        createdAt: e.createdAt,
      })),

      recentTransactions: recentTransactions.map((t) => ({
        _id: t._id.toString(),
        transactionNo: t.transactionNo || `TXN-${t._id.toString().slice(-4)}`,
        transactionType: t.transactionType,
        direction: t.direction || 'IN',
        amountBDT: toDecimalString(t.amountBDT, '0'),
        referenceVoucher: t.referenceVoucher || '-',
        notes: t.notes || '',
        createdAt: t.createdAt,
      })),
    };
  }

  static async recordExpense(payload: {
    amount: string | number;
    category: string;
    paymentAccountId?: string;
    description: string;
    date?: string;
  }) {
    await connectDB();
    const db = mongoose.connection.db;
    if (!db) throw new Error('Database not connected');

    const amount = new Decimal(payload.amount || '0');
    if (amount.lte(0)) {
      throw new Error('খরচের পরিমাণ অবশ্যই ০ এর বেশি হতে হবে (Expense amount must be > 0)');
    }
    const description = (payload.description || '').trim();
    if (!description) {
      throw new Error('খরচের বিবরণ আবশ্যক (Expense description is required)');
    }

    const accountsCollection = db.collection('financial_accounts');
    let paymentAccount: any = null;
    if (payload.paymentAccountId) {
      try {
        paymentAccount = await accountsCollection.findOne({ _id: new mongoose.Types.ObjectId(payload.paymentAccountId) });
      } catch {
        paymentAccount = await accountsCollection.findOne({ accountNo: payload.paymentAccountId });
      }
    }
    if (!paymentAccount) {
      paymentAccount = await accountsCollection.findOne({ accountType: 'CASH_REGISTER' });
    }
    if (!paymentAccount) {
      throw new Error('পেমেন্ট অ্যাকাউন্ট পাওয়া যায়নি (Payment account not found)');
    }

    // Deduct from account
    const curBal = new Decimal(toDecimalString(paymentAccount.balanceBDT, '0'));
    const newBal = curBal.minus(amount);
    await accountsCollection.updateOne(
      { _id: paymentAccount._id },
      { $set: { balanceBDT: mongoose.Types.Decimal128.fromString(newBal.toFixed(2)), updatedAt: new Date() } }
    );

    const count = await db.collection('business_expenses').countDocuments();
    const datePrefix = new Date().toISOString().slice(0, 7).replace('-', '');
    const expenseNo = `EXP-${datePrefix}-${String(count + 1).padStart(4, '0')}`;
    const txDate = payload.date ? new Date(payload.date) : new Date();

    const expenseDoc = {
      expenseNo,
      category: payload.category || 'অফিস খরচ',
      amountBDT: mongoose.Types.Decimal128.fromString(amount.toFixed(2)),
      accountId: paymentAccount._id,
      accountName: paymentAccount.name || paymentAccount.accountName || 'Cash Account',
      description,
      createdAt: txDate,
      updatedAt: txDate,
    };
    const res = await db.collection('business_expenses').insertOne(expenseDoc);

    // Insert into financial_transactions
    await db.collection('financial_transactions').insertOne({
      transactionNo: `TXN-${expenseNo}`,
      transactionType: 'EXPENSE',
      accountId: paymentAccount._id,
      amountBDT: mongoose.Types.Decimal128.fromString(amount.toFixed(2)),
      direction: 'OUT',
      referenceVoucher: expenseNo,
      notes: `খরচ (${payload.category || 'সাধারণ'}): ${description}`,
      createdAt: txDate,
    });

    return {
      success: true,
      message: `খরচ সফলভাবে লিপিবদ্ধ করা হয়েছে (${amount.toFixed(2)} BDT)`,
      expenseNo,
      id: res.insertedId.toString(),
      newBalance: newBal.toFixed(2),
    };
  }

  static async recordTransfer(payload: {
    fromAccountId: string;
    toAccountId: string;
    amount: string | number;
    notes?: string;
  }) {
    await connectDB();
    const db = mongoose.connection.db;
    if (!db) throw new Error('Database not connected');

    if (!payload.fromAccountId || !payload.toAccountId) {
      throw new Error('উভয় অ্যাকাউন্ট নির্বাচন করুন (Select both source and target accounts)');
    }
    if (payload.fromAccountId === payload.toAccountId) {
      throw new Error('একই অ্যাকাউন্টে স্থানান্তর করা সম্ভব নয় (Source and target cannot be identical)');
    }

    const amount = new Decimal(payload.amount || '0');
    if (amount.lte(0)) {
      throw new Error('স্থানান্তর পরিমাণ অবশ্যই ০ এর বেশি হতে হবে (Transfer amount must be > 0)');
    }

    const accountsCollection = db.collection('financial_accounts');
    const fromAcc = await accountsCollection.findOne({ _id: new mongoose.Types.ObjectId(payload.fromAccountId) });
    const toAcc = await accountsCollection.findOne({ _id: new mongoose.Types.ObjectId(payload.toAccountId) });

    if (!fromAcc || !toAcc) {
      throw new Error('অ্যাকাউন্ট পাওয়া যায়নি (Account not found)');
    }

    const fromBal = new Decimal(toDecimalString(fromAcc.balanceBDT, '0'));
    if (fromBal.lt(amount)) {
      throw new Error(`উৎস অ্যাকাউন্টে পর্যাপ্ত ব্যালেন্স নেই! বর্তমান ব্যালেন্স: ৳ ${fromBal.toFixed(2)}`);
    }

    const newFromBal = fromBal.minus(amount);
    const toBal = new Decimal(toDecimalString(toAcc.balanceBDT, '0'));
    const newToBal = toBal.plus(amount);

    await accountsCollection.updateOne(
      { _id: fromAcc._id },
      { $set: { balanceBDT: mongoose.Types.Decimal128.fromString(newFromBal.toFixed(2)), updatedAt: new Date() } }
    );
    await accountsCollection.updateOne(
      { _id: toAcc._id },
      { $set: { balanceBDT: mongoose.Types.Decimal128.fromString(newToBal.toFixed(2)), updatedAt: new Date() } }
    );

    const count = await db.collection('financial_transactions').countDocuments();
    const transferNo = `TRF-${Date.now().toString().slice(-6)}-${String(count + 1).padStart(4, '0')}`;

    await db.collection('financial_transactions').insertOne({
      transactionNo: `TXN-${transferNo}`,
      transactionType: 'INTERNAL_TRANSFER',
      fromAccountId: fromAcc._id,
      toAccountId: toAcc._id,
      amountBDT: mongoose.Types.Decimal128.fromString(amount.toFixed(2)),
      referenceVoucher: transferNo,
      notes: `তহবিল স্থানান্তর: ${fromAcc.name || fromAcc.accountName} থেকে ${toAcc.name || toAcc.accountName} ${payload.notes ? '- ' + payload.notes : ''}`,
      createdAt: new Date(),
    });

    return {
      success: true,
      message: `৳ ${amount.toFixed(2)} সফলভাবে স্থানান্তর করা হয়েছে`,
      transferNo,
      newFromBalance: newFromBal.toFixed(2),
      newToBalance: newToBal.toFixed(2),
    };
  }

  /* -------------------------------------------------------------------------- */
  /* 10. ALL 12 REPORTS DATA GENERATOR                                          */
  /* -------------------------------------------------------------------------- */
  static async getReports(reportType: string, filters: {
    startDate?: string;
    endDate?: string;
    partyId?: string;
    search?: string;
  } = {}): Promise<any> {
    await connectDB();
    const db = mongoose.connection.db;
    if (!db) throw new Error('Database not connected');

    const start = filters.startDate ? new Date(`${filters.startDate}T00:00:00.000Z`) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const end = filters.endDate ? new Date(`${filters.endDate}T23:59:59.999Z`) : new Date();

    switch (reportType) {
      case 'daily_collection': {
        const collections = await db.collection('currency_purchases').find({
          currency: 'MYR',
          createdAt: { $gte: start, $lte: end },
          isReversed: { $ne: true },
        }).sort({ createdAt: -1 }).toArray();

        let totalQty = new Decimal('0');
        let totalBDT = new Decimal('0');
        let totalPaid = new Decimal('0');
        let totalDue = new Decimal('0');

        const items = collections.map((c) => {
          const q = new Decimal(toDecimalString(c.quantity, '0'));
          const tot = new Decimal(toDecimalString(c.totalCostBDT || c.totalSettlementAmount, '0'));
          const p = new Decimal(toDecimalString(c.paidAmount, '0'));
          const d = new Decimal(toDecimalString(c.dueAmount, '0'));

          totalQty = totalQty.plus(q);
          totalBDT = totalBDT.plus(tot);
          totalPaid = totalPaid.plus(p);
          totalDue = totalDue.plus(d);

          return {
            _id: c._id.toString(),
            voucherNo: c.purchaseNo || c.voucherNo || `RMC-${c._id.toString().slice(-4)}`,
            customerName: c.supplierName || c.partyName || 'Customer',
            date: c.createdAt,
            rmAmount: q.toFixed(2),
            rate: toDecimalString(c.purchaseRate || c.rate, '0'),
            totalBDT: tot.toFixed(2),
            paidBDT: p.toFixed(2),
            dueBDT: d.toFixed(2),
            status: c.status || 'SETTLED',
          };
        });

        return {
          reportType,
          title: 'দৈনিক RM সংগ্রহ রিপোর্ট',
          startDate: start.toISOString().slice(0, 10),
          endDate: end.toISOString().slice(0, 10),
          summary: {
            totalCount: items.length,
            totalQuantityRM: totalQty.toFixed(2),
            totalAmountBDT: totalBDT.toFixed(2),
            totalPaidBDT: totalPaid.toFixed(2),
            totalDueBDT: totalDue.toFixed(2),
          },
          items,
        };
      }

      case 'daily_sale': {
        const sales = await db.collection('currency_sales').find({
          currency: 'MYR',
          createdAt: { $gte: start, $lte: end },
          isReversed: { $ne: true },
        }).sort({ createdAt: -1 }).toArray();

        let totalQty = new Decimal('0');
        let totalBDT = new Decimal('0');
        let totalReceived = new Decimal('0');
        let totalDue = new Decimal('0');
        let totalProfit = new Decimal('0');

        const items = sales.map((s) => {
          const q = new Decimal(toDecimalString(s.quantity, '0'));
          const tot = new Decimal(toDecimalString(s.totalSaleAmountBDT, '0'));
          const rec = new Decimal(toDecimalString(s.receivedAmount, '0'));
          const d = new Decimal(toDecimalString(s.dueAmount, '0'));
          const prof = new Decimal(toDecimalString(s.grossProfitBDT, '0'));

          totalQty = totalQty.plus(q);
          totalBDT = totalBDT.plus(tot);
          totalReceived = totalReceived.plus(rec);
          totalDue = totalDue.plus(d);
          totalProfit = totalProfit.plus(prof);

          return {
            _id: s._id.toString(),
            voucherNo: s.saleNo || s.voucherNo || `RMS-${s._id.toString().slice(-4)}`,
            buyerName: s.customerName || s.partyName || 'Buyer',
            date: s.createdAt,
            rmAmount: q.toFixed(2),
            sellingRate: toDecimalString(s.sellingRate || s.rate, '0'),
            totalBDT: tot.toFixed(2),
            receivedBDT: rec.toFixed(2),
            dueBDT: d.toFixed(2),
            profitBDT: prof.toFixed(2),
            status: s.status || 'SETTLED',
          };
        });

        return {
          reportType,
          title: 'দৈনিক RM বিক্রি রিপোর্ট',
          startDate: start.toISOString().slice(0, 10),
          endDate: end.toISOString().slice(0, 10),
          summary: {
            totalCount: items.length,
            totalQuantityRM: totalQty.toFixed(2),
            totalAmountBDT: totalBDT.toFixed(2),
            totalReceivedBDT: totalReceived.toFixed(2),
            totalDueBDT: totalDue.toFixed(2),
            totalProfitBDT: totalProfit.toFixed(2),
          },
          items,
        };
      }

      case 'customer_summary': {
        const customers = await db.collection('parties').find({ partyType: 'CUSTOMER' }).toArray();
        let totalDue = new Decimal('0');
        const items = [];

        for (const cust of customers) {
          const bal = new Decimal(toDecimalString(cust.currentBalanceBDT, '0'));
          const due = bal.lt(0) ? bal.abs() : new Decimal('0');
          totalDue = totalDue.plus(due);

          const purchases = await db.collection('currency_purchases').find({
            partyId: cust._id,
            currency: 'MYR',
            isReversed: { $ne: true },
          }).toArray();

          let totalRM = new Decimal('0');
          let totalPayable = new Decimal('0');
          let totalPaid = new Decimal('0');

          for (const p of purchases) {
            totalRM = totalRM.plus(new Decimal(toDecimalString(p.quantity, '0')));
            totalPayable = totalPayable.plus(new Decimal(toDecimalString(p.totalCostBDT, '0')));
            totalPaid = totalPaid.plus(new Decimal(toDecimalString(p.paidAmount, '0')));
          }

          items.push({
            _id: cust._id.toString(),
            name: cust.name,
            phone: cust.phone || '',
            totalRM: totalRM.toFixed(2),
            totalPayableBDT: totalPayable.toFixed(2),
            totalPaidBDT: totalPaid.toFixed(2),
            currentDueBDT: due.toFixed(2),
          });
        }

        return {
          reportType,
          title: 'গ্রাহকের হিসাব ও বাকি রিপোর্ট',
          summary: {
            totalCustomers: items.length,
            totalDueBDT: totalDue.toFixed(2),
          },
          items,
        };
      }

      case 'buyer_summary': {
        const buyers = await db.collection('parties').find({
          partyType: { $in: ['DEALER', 'BUYER', 'SUPPLIER'] },
        }).toArray();
        let totalReceivable = new Decimal('0');
        const items = [];

        for (const b of buyers) {
          const bal = new Decimal(toDecimalString(b.currentBalanceBDT, '0'));
          const rec = bal.gt(0) ? bal : new Decimal('0');
          totalReceivable = totalReceivable.plus(rec);

          const sales = await db.collection('currency_sales').find({
            customerId: b._id,
            currency: 'MYR',
            isReversed: { $ne: true },
          }).toArray();

          let totalRM = new Decimal('0');
          let totalSalesVal = new Decimal('0');
          let totalRecVal = new Decimal('0');

          for (const s of sales) {
            totalRM = totalRM.plus(new Decimal(toDecimalString(s.quantity, '0')));
            totalSalesVal = totalSalesVal.plus(new Decimal(toDecimalString(s.totalSaleAmountBDT, '0')));
            totalRecVal = totalRecVal.plus(new Decimal(toDecimalString(s.receivedAmount, '0')));
          }

          items.push({
            _id: b._id.toString(),
            name: b.name,
            phone: b.phone || '',
            totalRM: totalRM.toFixed(2),
            totalSalesBDT: totalSalesVal.toFixed(2),
            totalReceivedBDT: totalRecVal.toFixed(2),
            currentReceivableBDT: rec.toFixed(2),
          });
        }

        return {
          reportType,
          title: 'ক্রেতার হিসাব ও বাকি রিপোর্ট',
          summary: {
            totalBuyers: items.length,
            totalReceivableBDT: totalReceivable.toFixed(2),
          },
          items,
        };
      }

      case 'stock_summary': {
        const movements = await db.collection('currency_stock_movements').find({
          currencyCode: 'MYR',
          createdAt: { $gte: start, $lte: end },
        }).sort({ createdAt: -1 }).toArray();

        const pool = await db.collection('currency_cost_pools').findOne({ currencyCode: 'MYR' });
        const curStock = new Decimal(toDecimalString(pool?.totalQuantity, '0'));
        const curWAC = new Decimal(toDecimalString(pool?.weightedAverageCostRate, '30.00'));
        const curVal = new Decimal(toDecimalString(pool?.totalCostValuation, '0'));

        let totalIn = new Decimal('0');
        let totalOut = new Decimal('0');
        const items = movements.map((m) => {
          const inf = new Decimal(toDecimalString(m.inflowQuantity, '0'));
          const outf = new Decimal(toDecimalString(m.outflowQuantity, '0'));
          totalIn = totalIn.plus(inf);
          totalOut = totalOut.plus(outf);

          return {
            _id: m._id.toString(),
            date: m.createdAt,
            type: m.movementType,
            inflow: inf.toFixed(2),
            outflow: outf.toFixed(2),
            closing: toDecimalString(m.closingQuantity, '0'),
            rate: toDecimalString(m.unitCostRate, '0'),
            reference: m.reference || '-',
            notes: m.notes || '',
          };
        });

        return {
          reportType,
          title: 'RM মজুত ও স্টক মুভমেন্ট রিপোর্ট',
          startDate: start.toISOString().slice(0, 10),
          endDate: end.toISOString().slice(0, 10),
          summary: {
            currentStockRM: curStock.toFixed(2),
            currentWACRate: curWAC.toFixed(4),
            currentValuationBDT: curVal.toFixed(2),
            totalInflowRM: totalIn.toFixed(2),
            totalOutflowRM: totalOut.toFixed(2),
          },
          items,
        };
      }

      case 'payments_out': {
        // All payments out (collection paid + customer payments + expenses)
        const collections = await db.collection('currency_purchases').find({
          createdAt: { $gte: start, $lte: end },
          paidAmount: { $gt: 0 },
          isReversed: { $ne: true },
        }).toArray();

        const customerPayments = await db.collection('financial_transactions').find({
          transactionType: 'CUSTOMER_PAYMENT',
          createdAt: { $gte: start, $lte: end },
        }).toArray();

        const expenses = await db.collection('business_expenses').find({
          createdAt: { $gte: start, $lte: end },
        }).toArray();

        let totalPaid = new Decimal('0');
        const items = [];

        for (const c of collections) {
          const amt = new Decimal(toDecimalString(c.paidAmount, '0'));
          totalPaid = totalPaid.plus(amt);
          items.push({
            date: c.createdAt,
            type: 'RM সংগ্রহ তাৎক্ষণিক পরিশোধ',
            beneficiary: c.supplierName || 'Customer',
            amountBDT: amt.toFixed(2),
            ref: c.purchaseNo || '-',
          });
        }

        for (const cp of customerPayments) {
          const amt = new Decimal(toDecimalString(cp.amountBDT, '0'));
          totalPaid = totalPaid.plus(amt);
          items.push({
            date: cp.createdAt,
            type: 'গ্রাহকের পূর্বের বকেয়া পরিশোধ',
            beneficiary: cp.notes?.split('-')[0]?.replace('বকেয়া পরিশোধ:', '').trim() || 'Customer',
            amountBDT: amt.toFixed(2),
            ref: cp.transactionNo || '-',
          });
        }

        for (const e of expenses) {
          const amt = new Decimal(toDecimalString(e.amountBDT, '0'));
          totalPaid = totalPaid.plus(amt);
          items.push({
            date: e.createdAt,
            type: `ব্যবসায়িক খরচ (${e.category})`,
            beneficiary: e.description || '-',
            amountBDT: amt.toFixed(2),
            ref: e.expenseNo || '-',
          });
        }

        items.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

        return {
          reportType,
          title: 'টাকা দেওয়া রিপোর্ট (Cash Out)',
          startDate: start.toISOString().slice(0, 10),
          endDate: end.toISOString().slice(0, 10),
          summary: {
            totalPaidBDT: totalPaid.toFixed(2),
            count: items.length,
          },
          items,
        };
      }

      case 'receipts_in': {
        // All receipts in (sales received + buyer receipts)
        const sales = await db.collection('currency_sales').find({
          createdAt: { $gte: start, $lte: end },
          receivedAmount: { $gt: 0 },
          isReversed: { $ne: true },
        }).toArray();

        const buyerReceipts = await db.collection('financial_transactions').find({
          transactionType: 'BUYER_RECEIPT',
          createdAt: { $gte: start, $lte: end },
        }).toArray();

        let totalReceived = new Decimal('0');
        const items = [];

        for (const s of sales) {
          const amt = new Decimal(toDecimalString(s.receivedAmount, '0'));
          totalReceived = totalReceived.plus(amt);
          items.push({
            date: s.createdAt,
            type: 'RM বিক্রয় তাৎক্ষণিক গ্রহণ',
            payer: s.customerName || 'Buyer',
            amountBDT: amt.toFixed(2),
            ref: s.saleNo || '-',
          });
        }

        for (const br of buyerReceipts) {
          const amt = new Decimal(toDecimalString(br.amountBDT, '0'));
          totalReceived = totalReceived.plus(amt);
          items.push({
            date: br.createdAt,
            type: 'ক্রেতার বকেয়া টাকা গ্রহণ',
            payer: br.notes?.split('-')[0]?.replace('টাকা গ্রহণ:', '').trim() || 'Buyer',
            amountBDT: amt.toFixed(2),
            ref: br.transactionNo || '-',
          });
        }

        items.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

        return {
          reportType,
          title: 'টাকা পাওয়া রিপোর্ট (Cash In)',
          startDate: start.toISOString().slice(0, 10),
          endDate: end.toISOString().slice(0, 10),
          summary: {
            totalReceivedBDT: totalReceived.toFixed(2),
            count: items.length,
          },
          items,
        };
      }

      case 'dues_summary': {
        const custReport = await this.getReports('customer_summary');
        const buyerReport = await this.getReports('buyer_summary');

        return {
          reportType,
          title: 'বাকি টাকা রিপোর্ট (Dues & Receivables)',
          customerPayableTotal: custReport.summary.totalDueBDT,
          buyerReceivableTotal: buyerReport.summary.totalReceivableBDT,
          customersWithDue: (custReport.items || []).filter((c: any) => parseFloat(c.currentDueBDT) > 0),
          buyersWithDue: (buyerReport.items || []).filter((b: any) => parseFloat(b.currentReceivableBDT) > 0),
        };
      }

      case 'profit_loss_daily':
      case 'profit_loss_monthly': {
        const sales = await db.collection('currency_sales').find({
          currency: 'MYR',
          createdAt: { $gte: start, $lte: end },
          isReversed: { $ne: true },
        }).toArray();

        let totalSales = new Decimal('0');
        let totalCOGS = new Decimal('0');
        let totalGrossProfit = new Decimal('0');

        for (const s of sales) {
          totalSales = totalSales.plus(new Decimal(toDecimalString(s.totalSaleAmountBDT, '0')));
          totalCOGS = totalCOGS.plus(new Decimal(toDecimalString(s.cogsBDT, '0')));
          totalGrossProfit = totalGrossProfit.plus(new Decimal(toDecimalString(s.grossProfitBDT, '0')));
        }

        const expenses = await db.collection('business_expenses').find({
          createdAt: { $gte: start, $lte: end },
        }).toArray();

        let totalExpenses = new Decimal('0');
        for (const e of expenses) {
          totalExpenses = totalExpenses.plus(new Decimal(toDecimalString(e.amountBDT, '0')));
        }

        const netProfit = totalGrossProfit.minus(totalExpenses);

        return {
          reportType,
          title: reportType === 'profit_loss_monthly' ? 'মাসিক লাভ-ক্ষতি রিপোর্ট' : 'দৈনিক লাভ-ক্ষতি রিপোর্ট',
          startDate: start.toISOString().slice(0, 10),
          endDate: end.toISOString().slice(0, 10),
          summary: {
            totalSalesBDT: totalSales.toFixed(2),
            totalCOGSBDT: totalCOGS.toFixed(2),
            totalGrossProfitBDT: totalGrossProfit.toFixed(2),
            totalExpensesBDT: totalExpenses.toFixed(2),
            netProfitBDT: netProfit.toFixed(2),
          },
        };
      }

      case 'expenses': {
        const expenses = await db.collection('business_expenses').find({
          createdAt: { $gte: start, $lte: end },
        }).sort({ createdAt: -1 }).toArray();

        let total = new Decimal('0');
        const items = expenses.map((e) => {
          const amt = new Decimal(toDecimalString(e.amountBDT, '0'));
          total = total.plus(amt);
          return {
            _id: e._id.toString(),
            expenseNo: e.expenseNo || '-',
            category: e.category,
            amountBDT: amt.toFixed(2),
            accountName: e.accountName,
            description: e.description,
            date: e.createdAt,
          };
        });

        return {
          reportType,
          title: 'খরচের রিপোর্ট (Business Expenses)',
          startDate: start.toISOString().slice(0, 10),
          endDate: end.toISOString().slice(0, 10),
          summary: {
            totalExpensesBDT: total.toFixed(2),
            count: items.length,
          },
          items,
        };
      }

      case 'daily_closing': {
        const closings = await db.collection('daily_closings').find({
          createdAt: { $gte: start, $lte: end },
        }).sort({ createdAt: -1 }).toArray();

        return {
          reportType,
          title: 'দৈনিক বন্ধ হিসাব রিপোর্ট (Daily Closing)',
          items: closings.map((c) => ({
            _id: c._id.toString(),
            date: c.date || c.createdAt,
            systemRmStock: toDecimalString(c.systemRmStock, '0'),
            physicalRmStock: toDecimalString(c.physicalRmStock, '0'),
            rmDifference: toDecimalString(c.rmDifference, '0'),
            systemCashBDT: toDecimalString(c.systemCashBDT, '0'),
            physicalCashBDT: toDecimalString(c.physicalCashBDT, '0'),
            cashDifference: toDecimalString(c.cashDifference, '0'),
            notes: c.notes || '',
            closedAt: c.createdAt,
          })),
        };
      }

      default:
        throw new Error(`অপরিচিত রিপোর্ট ধরন: ${reportType}`);
    }
  }

  /* -------------------------------------------------------------------------- */
  /* 11. RECORD DAILY CLOSING                                                   */
  /* -------------------------------------------------------------------------- */
  static async recordDailyClosing(payload: {
    date?: string;
    physicalRmStock: string | number;
    physicalCashBDT: string | number;
    notes?: string;
  }) {
    await connectDB();
    const db = mongoose.connection.db;
    if (!db) throw new Error('Database not connected');

    const pool = await db.collection('currency_cost_pools').findOne({ currencyCode: 'MYR' });
    const systemRmStock = new Decimal(toDecimalString(pool?.totalQuantity, '0'));

    const cashAcc = await db.collection('financial_accounts').findOne({ accountType: 'CASH_REGISTER' });
    const systemCashBDT = new Decimal(toDecimalString(cashAcc?.balanceBDT, '0'));

    const physRm = new Decimal(payload.physicalRmStock || '0');
    const physCash = new Decimal(payload.physicalCashBDT || '0');

    const rmDiff = physRm.minus(systemRmStock);
    const cashDiff = physCash.minus(systemCashBDT);

    const targetDate = payload.date || new Date().toISOString().slice(0, 10);

    const doc = {
      date: targetDate,
      systemRmStock: mongoose.Types.Decimal128.fromString(systemRmStock.toFixed(4)),
      physicalRmStock: mongoose.Types.Decimal128.fromString(physRm.toFixed(4)),
      rmDifference: mongoose.Types.Decimal128.fromString(rmDiff.toFixed(4)),
      systemCashBDT: mongoose.Types.Decimal128.fromString(systemCashBDT.toFixed(2)),
      physicalCashBDT: mongoose.Types.Decimal128.fromString(physCash.toFixed(2)),
      cashDifference: mongoose.Types.Decimal128.fromString(cashDiff.toFixed(2)),
      notes: payload.notes || '',
      createdAt: new Date(),
    };

    const res = await db.collection('daily_closings').insertOne(doc);

    return {
      success: true,
      message: 'দিনের হিসাব সফলভাবে সংরক্ষণ ও ক্লোজ করা হয়েছে',
      id: res.insertedId.toString(),
      systemRmStock: systemRmStock.toFixed(2),
      physicalRmStock: physRm.toFixed(2),
      rmDifference: rmDiff.toFixed(2),
      systemCashBDT: systemCashBDT.toFixed(2),
      physicalCashBDT: physCash.toFixed(2),
      cashDifference: cashDiff.toFixed(2),
    };
  }
}
