const cron = require('node-cron');

const { refreshPlacesCache } = require('./refreshPlacesCache');
const { refreshEventsCache } = require('./refreshEventsCache');
const { checkPrices } = require('./priceCheckJob');
const { runExpireTransactions } = require('./expireTransactionsJob');

/**
 * Background job scheduler (node-cron).
 *
 * Disabled by default — set ENABLE_JOBS=true to run in-process. In multi-instance
 * deployments enable it on ONE instance only, or move to an external scheduler, so
 * cache refreshes and the expiry sweep don't run N times in parallel.
 *
 * Each schedule is overridable via env so ops can retune cadence without a code
 * change. Every run is wrapped so a throwing job logs and never crashes the process.
 */

// timezone applies to the fixed-time (daily) schedules; interval schedules ignore it
const TIMEZONE = process.env.JOBS_TIMEZONE || 'Asia/Ho_Chi_Minh';

const SCHEDULES = [
  {
    name: 'refreshPlacesCache',
    // daily 04:17 — off the hour so it doesn't collide with other :00 cron work
    cron: process.env.CRON_REFRESH_PLACES || '17 4 * * *',
    run: refreshPlacesCache,
  },
  {
    name: 'refreshEventsCache',
    // daily 04:47 — staggered 30 min after the places refresh
    cron: process.env.CRON_REFRESH_EVENTS || '47 4 * * *',
    run: refreshEventsCache,
  },
  {
    name: 'priceCheck',
    // every 6 hours at :23 (no-op until a price API is wired — OQ5/T38)
    cron: process.env.CRON_PRICE_CHECK || '23 */6 * * *',
    run: checkPrices,
  },
  {
    name: 'expireTransactions',
    // every 15 min — sweeps abandoned pending payments and releases held tour seats
    cron: process.env.CRON_EXPIRE_TXNS || '*/15 * * * *',
    run: runExpireTransactions,
  },
];

// Guards against overlapping runs of the same job if one execution runs long.
const running = new Set();

const wrap = (name, run) => async () => {
  if (running.has(name)) {
    console.warn(`[jobs] skip ${name}: previous run still in progress`);
    return;
  }
  running.add(name);
  const startedAt = Date.now();
  try {
    const result = await run();
    console.log(
      `[jobs] ${name} done in ${Date.now() - startedAt}ms`,
      result ? JSON.stringify(result) : ''
    );
  } catch (error) {
    console.error(`[jobs] ${name} failed: ${error.message}`);
  } finally {
    running.delete(name);
  }
};

/**
 * Register all cron jobs. Returns the list of created tasks (empty when disabled),
 * so a caller/test can stop them. Call only after the DB connection is ready.
 */
const startJobs = () => {
  if (String(process.env.ENABLE_JOBS).toLowerCase() !== 'true') {
    console.log('[jobs] disabled (set ENABLE_JOBS=true to enable)');
    return [];
  }

  const tasks = [];
  for (const { name, cron: expr, run } of SCHEDULES) {
    if (!cron.validate(expr)) {
      console.error(`[jobs] invalid cron for ${name}: "${expr}" — skipped`);
      continue;
    }
    const task = cron.schedule(expr, wrap(name, run), { timezone: TIMEZONE });
    tasks.push(task);
    console.log(`[jobs] scheduled ${name} @ "${expr}" (${TIMEZONE})`);
  }
  console.log(`[jobs] ${tasks.length} job(s) active`);
  return tasks;
};

module.exports = { startJobs, SCHEDULES };
