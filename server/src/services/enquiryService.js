const ApiError = require('../utils/ApiError');
const { generateCode, resolveByIdOrCode } = require('../utils/lookup');
const { toNumber, roundMoney, todayISO } = require('../utils/formatters');
const { recordAudit } = require('./auditService');
const {
  sequelize,
  EnquiryRequest,
  ClientProfile,
  StaffProfile,
  Customer,
  User,
  FeedDealer,
  FeedCatalogItem,
  FeedDisbursement,
  LoanFeedRecord,
  LedgerTransaction,
} = require('../models');

const CATEGORY_TO_LABEL = {
  COW_FOOD: 'Cow Food',
  ADVANCE: 'Advance',
  LOAN: 'Loan',
  STAFF_EXPENSE: 'Staff Expense',
  CUSTOMER_ENQUIRY: 'Customer Enquiry',
};

const LABEL_TO_CATEGORY = {
  'cow food': 'COW_FOOD',
  cow_food: 'COW_FOOD',
  advance: 'ADVANCE',
  loan: 'LOAN',
  'staff expense': 'STAFF_EXPENSE',
  staff_expense: 'STAFF_EXPENSE',
  'customer enquiry': 'CUSTOMER_ENQUIRY',
  customer_enquiry: 'CUSTOMER_ENQUIRY',
};

const STATUS_TO_LABEL = {
  PENDING: 'Pending',
  UNDER_REVIEW: 'Under Review',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
};

function serializeEnquiry(enq) {
  return {
    id: enq.enquiryCode,
    dbId: enq.id,
    requestedAt: enq.requestedAt,
    clientCode: enq.client?.clientCode || enq.staff?.staffCode || enq.customer?.customerCode || '',
    clientName:
      enq.client?.user?.name || enq.staff?.user?.name || enq.customer?.name || 'Member',
    category: CATEGORY_TO_LABEL[enq.category] || enq.category,
    dealerName: enq.feedDealer?.dealerName || '',
    feedName: enq.feedItem?.name || '',
    packetCount: enq.packetCount,
    itemDetail: enq.itemDetail,
    amount: toNumber(enq.amount),
    cycleDeductionAmount: enq.cycleDeductionAmount !== null ? toNumber(enq.cycleDeductionAmount) : null,
    deductionPlan: enq.deductionPlan || '',
    status: STATUS_TO_LABEL[enq.status] || enq.status,
    notes: enq.notes || '',
  };
}

async function listEnquiries() {
  const rows = await EnquiryRequest.findAll({
    include: [
      { model: ClientProfile, as: 'client', include: [{ model: User, as: 'user', attributes: ['name'] }] },
      { model: StaffProfile, as: 'staff', include: [{ model: User, as: 'user', attributes: ['name'] }] },
      { model: Customer, as: 'customer', attributes: ['name', 'customerCode'] },
      { model: FeedDealer, as: 'feedDealer', attributes: ['dealerName'] },
      { model: FeedCatalogItem, as: 'feedItem', attributes: ['name', 'ratePerBag'] },
    ],
    order: [['requestedAt', 'DESC'], ['id', 'DESC']],
  });
  return rows.map(serializeEnquiry);
}

async function createEnquiry(payload) {
  const category = LABEL_TO_CATEGORY[String(payload.category || '').toLowerCase()] || 'COW_FOOD';
  let client = null;
  if (payload.clientCode || payload.clientId) {
    client = await resolveByIdOrCode(ClientProfile, payload.clientId || payload.clientCode, 'clientCode');
  }

  const created = await EnquiryRequest.create({
    enquiryCode: generateCode('ENQ'),
    requestedAt: payload.requestedAt || todayISO(),
    requesterType: payload.requesterType || 'CLIENT',
    clientId: client?.id || null,
    category,
    packetCount: payload.packetCount || null,
    itemDetail: payload.itemDetail || 'Request',
    amount: toNumber(payload.amount, 0),
    cycleDeductionAmount:
      payload.cycleDeductionAmount != null ? toNumber(payload.cycleDeductionAmount) : null,
    deductionPlan: payload.deductionPlan || null,
    status: 'PENDING',
    notes: payload.notes || null,
  });

  const hydrated = await EnquiryRequest.findByPk(created.id, {
    include: [{ model: ClientProfile, as: 'client', include: [{ model: User, as: 'user', attributes: ['name'] }] }],
  });
  return serializeEnquiry(hydrated);
}

async function decideEnquiry(idOrCode, { status, remarks, details }, reviewedByUserId) {
  const normalizedStatus = String(status || '').toUpperCase();
  if (!['APPROVED', 'REJECTED', 'UNDER_REVIEW'].includes(normalizedStatus)) {
    throw ApiError.badRequest('Status must be Approved, Rejected, or Under Review');
  }

  return sequelize.transaction(async (transaction) => {
    const enquiry = await resolveByIdOrCode(EnquiryRequest, idOrCode, 'enquiryCode', {
      include: [
        { model: ClientProfile, as: 'client', include: [{ model: User, as: 'user', attributes: ['name'] }] },
        { model: FeedDealer, as: 'feedDealer' },
        { model: FeedCatalogItem, as: 'feedItem' },
      ],
      transaction,
    });

    if (enquiry.status === 'APPROVED') {
      throw ApiError.conflict('This enquiry has already been approved');
    }

    const oldStatus = enquiry.status;
    const approvedAmount = roundMoney(details?.approvedAmount ?? enquiry.amount);
    const packetCount = details?.packetCount ? Number(details.packetCount) : enquiry.packetCount;

    let feedDealer = enquiry.feedDealer;
    if (details?.dealerName) {
      feedDealer =
        (await FeedDealer.findOne({ where: { dealerName: details.dealerName }, transaction })) ||
        feedDealer;
    }

    let feedItem = enquiry.feedItem;
    if (details?.feedName) {
      feedItem =
        (await FeedCatalogItem.findOne({ where: { name: details.feedName }, transaction })) ||
        feedItem;
    }

    const updatedItemDetail =
      enquiry.category === 'COW_FOOD' && packetCount && feedItem
        ? `${packetCount} Bags × ${feedItem.name}`
        : enquiry.itemDetail;

    await enquiry.update(
      {
        status: normalizedStatus,
        notes: remarks || enquiry.notes,
        amount: approvedAmount,
        packetCount,
        feedDealerId: feedDealer?.id || enquiry.feedDealerId,
        feedItemId: feedItem?.id || enquiry.feedItemId,
        itemDetail: updatedItemDetail,
        reviewedByUserId,
        reviewedAt: new Date(),
      },
      { transaction }
    );

    if (normalizedStatus === 'APPROVED' && enquiry.clientId) {
      const today = todayISO();
      const paymentMode =
        details?.paymentMode === 'Hand Cash'
          ? 'DIRECT_CASH'
          : 'CYCLE_DEDUCTION';
      const isCash = paymentMode === 'DIRECT_CASH';
      const cycleDed = roundMoney(
        isCash
          ? approvedAmount
          : details?.cycleDeductionAmount ?? enquiry.cycleDeductionAmount ?? approvedAmount
      );

      if (enquiry.category === 'COW_FOOD' && feedDealer && feedItem) {
        await FeedDisbursement.create(
          {
            disburseDate: today,
            clientId: enquiry.clientId,
            dealerId: feedDealer.id,
            feedItemId: feedItem.id,
            routeId: enquiry.client?.routeId || null,
            bags: packetCount || 1,
            unitPrice: toNumber(details?.unitPrice, toNumber(feedItem.ratePerBag)),
            totalAmount: approvedAmount,
            enquiryId: enquiry.id,
            note: isCash ? 'Paid by Hand Cash' : `Deduct ₹${cycleDed}/cycle`,
          },
          { transaction }
        );

        await LoanFeedRecord.create(
          {
            recordCode: generateCode('LF'),
            issueDate: today,
            partyType: 'CLIENT',
            clientId: enquiry.clientId,
            dealerId: feedDealer.id,
            feedItemId: feedItem.id,
            category: 'COW_FOOD',
            itemDetail: `${packetCount || 1} Bags × ${feedItem.name} from ${feedDealer.dealerName}`,
            packetCount: packetCount || 1,
            unitPrice: toNumber(details?.unitPrice, toNumber(feedItem.ratePerBag)),
            totalAmount: approvedAmount,
            cycleDeductionAmount: cycleDed,
            recoveredAmount: isCash ? approvedAmount : 0,
            pendingBalance: isCash ? 0 : approvedAmount,
            settlementMode: paymentMode,
            status: isCash ? 'CLOSED' : 'ACTIVE',
            enquiryId: enquiry.id,
          },
          { transaction }
        );

        await LedgerTransaction.create(
          {
            txnCode: generateCode('TXN'),
            txnDate: today,
            accountName: isCash ? 'Petty Cashbook' : feedDealer.dealerName,
            paymentMode: isCash ? 'HAND_CASH' : 'ADJUSTMENT',
            category: isCash ? 'Feed Sale (Hand Cash)' : 'Cow Food Credit Issue',
            sourceModule: 'Cow Food',
            description: `${enquiry.client?.user?.name || 'Client'} bought ${packetCount || 1} ${feedItem.name} from ${feedDealer.dealerName}`,
            type: isCash ? 'CREDIT' : 'DEBIT',
            amount: approvedAmount,
            status: 'CLEARED',
            referenceType: 'ENQUIRY',
            referenceId: enquiry.id,
            createdByUserId: reviewedByUserId,
          },
          { transaction }
        );
      } else if (enquiry.category === 'LOAN' || enquiry.category === 'ADVANCE') {
        await LoanFeedRecord.create(
          {
            recordCode: generateCode('LF'),
            issueDate: today,
            partyType: 'CLIENT',
            clientId: enquiry.clientId,
            category: enquiry.category,
            itemDetail: enquiry.itemDetail,
            packetCount: 0,
            unitPrice: 0,
            totalAmount: approvedAmount,
            cycleDeductionAmount: cycleDed,
            recoveredAmount: 0,
            pendingBalance: approvedAmount,
            settlementMode: 'CYCLE_DEDUCTION',
            status: 'ACTIVE',
            enquiryId: enquiry.id,
          },
          { transaction }
        );

        await LedgerTransaction.create(
          {
            txnCode: generateCode('TXN'),
            txnDate: today,
            accountName: isCash ? 'Petty Cashbook' : 'HDFC Operating A/c',
            paymentMode: isCash ? 'HAND_CASH' : 'BANK_UPI',
            category: 'Loan Advance',
            sourceModule: 'Loan & Advance',
            description: `${CATEGORY_TO_LABEL[enquiry.category]} Approved — ${enquiry.client?.user?.name || 'Client'}`,
            type: 'DEBIT',
            amount: approvedAmount,
            status: 'CLEARED',
            referenceType: 'ENQUIRY',
            referenceId: enquiry.id,
            createdByUserId: reviewedByUserId,
          },
          { transaction }
        );
      }
    }

    await recordAudit({
      entityType: 'EnquiryRequest',
      entityId: enquiry.enquiryCode,
      action: normalizedStatus,
      editedByUserId: reviewedByUserId,
      oldValue: { status: oldStatus },
      newValue: { status: normalizedStatus, approvedAmount, packetCount },
      transaction,
    });

    return {
      id: enquiry.enquiryCode,
      status: STATUS_TO_LABEL[normalizedStatus],
      remarks: enquiry.notes,
      details,
    };
  });
}

module.exports = { listEnquiries, createEnquiry, decideEnquiry };
