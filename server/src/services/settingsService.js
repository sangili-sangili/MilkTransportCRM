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

function mapCycleToFrontend(cycle) {
  return cycle === 'THIRTY_DAY' ? '30_DAY' : '15_DAY';
}

function mapCycleToDb(cycle) {
  return cycle === '30_DAY' || cycle === 'THIRTY_DAY' ? 'THIRTY_DAY' : 'FIFTEEN_DAY';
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
      companyAddress: settings.companyAddress,
      defaultCycle: mapCycleToFrontend(settings.defaultCycle),
      firstCycleEndDay: settings.firstCycleEndDay,
      payoutGraceDays: settings.payoutGraceDays,
      autoDeductFeed: Boolean(settings.autoDeductFeed),
      autoDeductLoans: Boolean(settings.autoDeductLoans),
      maxAdvancePercentOfCycleMilk: toNumber(settings.maxAdvancePercentOfCycleMilk),
      shrinkageAlertThresholdPercent: toNumber(settings.shrinkageAlertThresholdPercent),
      clientInhouseRatePerLiter: toNumber(settings.clientInhouseRatePerLiter, 42.5),
      retailInhouseRatePerLiter: toNumber(settings.retailInhouseRatePerLiter, 54.0),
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
        companyAddress: rules.companyAddress ?? settings.companyAddress,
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
      oldValue: previous,
      newValue: payload,
      transaction,
    });
  });

  return getSettings();
}

module.exports = { getSettings, saveSettings, mapCycleToFrontend, mapCycleToDb };
