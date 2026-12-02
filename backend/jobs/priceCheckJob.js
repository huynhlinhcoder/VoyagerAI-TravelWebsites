const PriceWatch = require('../models/PriceWatch');
const { sendNotification } = require('../services/notificationService');

/**
 * Cron job: check watched prices and notify on drops.
 * Run periodically (e.g. every 6 hours).
 */
const checkPrices = async () => {
  const watches = await PriceWatch.find({ active: true }).populate('user', 'email name');
  let checked = 0;
  let notified = 0;

  for (const watch of watches) {
    try {
      // Placeholder: fetch current price from external API
      // const currentPrice = await fetchPrice(watch.type, watch.destination, watch.dates);
      const currentPrice = null; // blocked on OQ5 — no price API integrated yet

      if (currentPrice == null) continue;

      const prevPrice = watch.lastPrice || currentPrice;
      const dropPercent = ((prevPrice - currentPrice) / prevPrice) * 100;

      watch.lastPrice = currentPrice;
      if (!watch.lowestPrice || currentPrice < watch.lowestPrice) {
        watch.lowestPrice = currentPrice;
      }
      watch.lastChecked = new Date();
      await watch.save();
      checked++;

      if (dropPercent >= watch.threshold) {
        await sendNotification({
          userId: watch.user._id,
          type: 'price_drop',
          subject: `Price drop alert: ${watch.type} down ${Math.round(dropPercent)}%`,
          body: `The ${watch.type} you're watching dropped from ${prevPrice} to ${currentPrice}.`,
        });
        notified++;
      }
    } catch (error) {
      console.error(`[priceCheckJob] Error for watch ${watch._id}: ${error.message}`);
    }
  }

  return { checked, notified };
};

module.exports = { checkPrices };
