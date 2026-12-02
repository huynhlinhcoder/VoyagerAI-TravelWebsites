const { sweepExpiredTransactions } = require('../services/paymentService');

/**
 * Cron-friendly job: expire pending payments past expiresAt and release any
 * reserved tour seats. Call from a scheduler (e.g. every 5–15 min) or via an
 * admin trigger.
 */
const runExpireTransactions = async () => {
  const result = await sweepExpiredTransactions();
  console.log(
    `[expireTransactionsJob] expired=${result.expired} seatsReleased=${result.seatsReleased}`
  );
  return result;
};

module.exports = { runExpireTransactions };
