const {
  sequelize,
  SystemSettings,
  RateChartTier,
  FeedDealer,
  FeedCatalogItem,
} = require('../models');
const { toNumber } = require('../utils/formatters');
const { generateCode } = require('../utils/lookup');
const { recordAudit } = require('./auditService');

const env = require('../config/env');

function mapCycleToFrontend(cycle) {
  return cycle === 'THIRTY_DAY' ? '30_DAY' : '15_DAY';
}

function mapCycleToDb(cycle) {
  return cycle === '30_DAY' || cycle === 'THIRTY_DAY' ? 'THIRTY_DAY' : 'FIFTEEN_DAY';
}

function redactSettingsForAudit(data) {
  if (!data || typeof data !== 'object') return data;
  const copy = JSON.parse(JSON.stringify(data));
  if (copy.cycleRules) {
    if (copy.cycleRules.companyLogo) {
      copy.cycleRules.companyLogo = `[LOGO:${copy.cycleRules.companyLogo.length}chars]`;
    }
    if (copy.cycleRules.smtpPass) {
      copy.cycleRules.smtpPass = '[REDACTED]';
    }
  }
  return copy;
}

async function getBranding() {
  const [settings] = await SystemSettings.findOrCreate({
    where: { id: 1 },
    defaults: { id: 1 },
  });
  return {
    companyName: settings.companyName || 'MilkTransportCRM',
    companyAddress: settings.companyAddress || '',
    companyLogo: settings.companyLogo || '',
    companyPhone: settings.companyPhone || '',
    companyEmail: settings.companyEmail || '',
  };
}

async function getSettings() {
  const [settings] = await SystemSettings.findOrCreate({
    where: { id: 1 },
    defaults: { id: 1 },
  });

  const tiers = await RateChartTier.findAll({
    where: { isActive: true },
    order: [['minFat', 'ASC']],
  });

  const dealers = await FeedDealer.findAll({
    where: { isActive: true },
    include: [
      {
        model: FeedCatalogItem,
        as: 'foods',
        where: { isActive: true },
        required: false,
      },
    ],
    order: [['id', 'ASC']],
  });

  return {
    rateChart: tiers.map((t) => ({
      id: `RC-${t.id}`,
      dbId: t.id,
      minFat: toNumber(t.minFat),
      maxFat: toNumber(t.maxFat),
      minSnf: toNumber(t.minSnf),
      baseRate: toNumber(t.baseRate),
      incentivePerDecimalFat: toNumber(t.incentivePerDecimalFat),
    })),
    cycleRules: {
      companyName: settings.companyName,
      companyAddress: settings.companyAddress || '',
      companyLogo: settings.companyLogo || '',
      companyPhone: settings.companyPhone || '',
      companyEmail: settings.companyEmail || '',
      defaultCycle: mapCycleToFrontend(settings.defaultCycle),
      firstCycleEndDay: settings.firstCycleEndDay,
      payoutGraceDays: settings.payoutGraceDays,
      autoDeductFeed: Boolean(settings.autoDeductFeed),
      autoDeductLoans: Boolean(settings.autoDeductLoans),
      maxAdvancePercentOfCycleMilk: toNumber(settings.maxAdvancePercentOfCycleMilk),
      shrinkageAlertThresholdPercent: toNumber(settings.shrinkageAlertThresholdPercent),
      clientInhouseRatePerLiter: toNumber(settings.clientInhouseRatePerLiter, 42.5),
      retailInhouseRatePerLiter: toNumber(settings.retailInhouseRatePerLiter, 54.0),
      smtpHost: settings.smtpHost || env.smtp.host || '',
      smtpPort: settings.smtpPort || env.smtp.port || 587,
      smtpUser: settings.smtpUser || env.smtp.user || '',
      smtpFromEmail: settings.smtpFromEmail || env.smtp.from || '',
      smtpPassSet: Boolean(settings.smtpPass || env.smtp.pass),
      smtpConfigured: Boolean(
        (settings.smtpHost || env.smtp.host) &&
          (settings.smtpUser || env.smtp.user) &&
          (settings.smtpPass || env.smtp.pass)
      ),
    },
    thirdPartyCowFoodDealers: dealers.map((d) => ({
      id: d.dealerCode,
      dbId: d.id,
      dealerName: d.dealerName,
      location: d.location || '',
      phone: d.phone || '',
      foods: (d.foods || []).map((f) => ({
        id: f.itemCode || `TPF-${f.id}`,
        dbId: f.id,
        name: f.name,
        ratePerBag: toNumber(f.ratePerBag),
        unitLabel: f.unitLabel,
      })),
    })),
  };
}

async function syncFeedDealers(dealersInput = [], transaction) {
  const activeDealerIds = [];

  for (const dealerData of dealersInput) {
    const code = dealerData.id && !String(dealerData.id).startsWith('DLR-')
      ? generateCode('DLR')
      : dealerData.id || generateCode('DLR');

    let dealer = dealerData.dbId
      ? await FeedDealer.findByPk(dealerData.dbId, { transaction })
      : await FeedDealer.findOne({ where: { dealerCode: code }, transaction });

    if (dealer) {
      await dealer.update(
        {
          dealerName: dealerData.dealerName,
          location: dealerData.location || null,
          phone: dealerData.phone || null,
          isActive: true,
        },
        { transaction }
      );
    } else {
      dealer = await FeedDealer.create(
        {
          dealerCode: code,
          dealerName: dealerData.dealerName,
          location: dealerData.location || null,
          phone: dealerData.phone || null,
          isActive: true,
        },
        { transaction }
      );
    }

    activeDealerIds.push(dealer.id);

    if (Array.isArray(dealerData.foods)) {
      const activeItemIds = [];
      for (const food of dealerData.foods) {
        const itemCode = food.id || generateCode('TPF');
        let item = food.dbId
          ? await FeedCatalogItem.findByPk(food.dbId, { transaction })
          : await FeedCatalogItem.findOne({ where: { itemCode }, transaction });

        if (item) {
          await item.update(
            {
              dealerId: dealer.id,
              name: food.name,
              ratePerBag: toNumber(food.ratePerBag, 0),
              unitLabel: food.unitLabel || item.unitLabel || '50kg Bag',
              isActive: true,
            },
            { transaction }
          );
        } else {
          item = await FeedCatalogItem.create(
            {
              dealerId: dealer.id,
              itemCode,
              name: food.name,
              unitLabel: food.unitLabel || '50kg Bag',
              ratePerBag: toNumber(food.ratePerBag, 0),
              isActive: true,
            },
            { transaction }
          );
        }
        activeItemIds.push(item.id);
      }

      await FeedCatalogItem.update(
        { isActive: false },
        {
          where: activeItemIds.length
            ? { dealerId: dealer.id, id: { [require('sequelize').Op.notIn]: activeItemIds } }
            : { dealerId: dealer.id },
          transaction,
        }
      );
    }
  }

  await FeedDealer.update(
    { isActive: false },
    {
      where: activeDealerIds.length
        ? { id: { [require('sequelize').Op.notIn]: activeDealerIds } }
        : {},
      transaction,
    }
  );
}

async function saveSettings(payload, editedByUserId) {
  const previous = await getSettings();

  await sequelize.transaction(async (transaction) => {
    const rules = payload.cycleRules || {};
    const [settings] = await SystemSettings.findOrCreate({
      where: { id: 1 },
      defaults: { id: 1 },
      transaction,
    });

    await settings.update(
      {
        companyName: rules.companyName ?? settings.companyName,
        companyAddress:
          rules.companyAddress !== undefined ? rules.companyAddress || null : settings.companyAddress,
        companyLogo:
          rules.companyLogo !== undefined ? rules.companyLogo || null : settings.companyLogo,
        companyPhone:
          rules.companyPhone !== undefined ? rules.companyPhone || null : settings.companyPhone,
        companyEmail:
          rules.companyEmail !== undefined ? rules.companyEmail || null : settings.companyEmail,
        defaultCycle: rules.defaultCycle ? mapCycleToDb(rules.defaultCycle) : settings.defaultCycle,
        firstCycleEndDay: rules.firstCycleEndDay ?? settings.firstCycleEndDay,
        payoutGraceDays: rules.payoutGraceDays ?? settings.payoutGraceDays,
        autoDeductFeed: rules.autoDeductFeed ?? settings.autoDeductFeed,
        autoDeductLoans: rules.autoDeductLoans ?? settings.autoDeductLoans,
        maxAdvancePercentOfCycleMilk: rules.maxAdvancePercentOfCycleMilk ?? settings.maxAdvancePercentOfCycleMilk,
        shrinkageAlertThresholdPercent:
          rules.shrinkageAlertThresholdPercent ?? settings.shrinkageAlertThresholdPercent,
        clientInhouseRatePerLiter: rules.clientInhouseRatePerLiter ?? settings.clientInhouseRatePerLiter,
        retailInhouseRatePerLiter: rules.retailInhouseRatePerLiter ?? settings.retailInhouseRatePerLiter,
        smtpHost: rules.smtpHost !== undefined ? rules.smtpHost || null : settings.smtpHost,
        smtpPort: rules.smtpPort !== undefined ? Number(rules.smtpPort || 587) : settings.smtpPort,
        smtpUser: rules.smtpUser !== undefined ? rules.smtpUser || null : settings.smtpUser,
        smtpPass:
          rules.smtpPass && String(rules.smtpPass).trim()
            ? String(rules.smtpPass).trim()
            : settings.smtpPass,
        smtpFromEmail:
          rules.smtpFromEmail !== undefined ? rules.smtpFromEmail || null : settings.smtpFromEmail,
      },
      { transaction }
    );

    if (Array.isArray(payload.rateChart)) {
      await RateChartTier.update({ isActive: false }, { where: {}, transaction });
      for (const tier of payload.rateChart) {
        await RateChartTier.create(
          {
            minFat: toNumber(tier.minFat, 3.5),
            maxFat: toNumber(tier.maxFat, 4.5),
            minSnf: toNumber(tier.minSnf, 8.0),
            baseRate: toNumber(tier.baseRate, 42.5),
            incentivePerDecimalFat: toNumber(tier.incentivePerDecimalFat, 0.75),
            isActive: true,
          },
          { transaction }
        );
      }
    }

    if (Array.isArray(payload.thirdPartyCowFoodDealers)) {
      await syncFeedDealers(payload.thirdPartyCowFoodDealers, transaction);
    }

    await recordAudit({
      entityType: 'SystemSettings',
      entityId: '1',
      action: 'UPDATE',
      editedByUserId,
      oldValue: redactSettingsForAudit(previous),
      newValue: redactSettingsForAudit(payload),
      transaction,
    });
  });

  return getSettings();
}

module.exports = { getBranding, getSettings, saveSettings, mapCycleToFrontend, mapCycleToDb };
