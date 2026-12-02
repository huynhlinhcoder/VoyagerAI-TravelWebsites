const mongoose = require('mongoose');
const Expense = require('../models/Expense');
const { assertTripAccess } = require('../utils/tripAccess');
const { logSecurityEvent, requestMeta, SEVERITY } = require('../utils/securityLogger');
const { sendServerError } = require('../middleware/errorHandler');

const denyIdor = (req, res, resource) => {
  logSecurityEvent(
    'access.idor_denied',
    { ...requestMeta(req), resource },
    SEVERITY.high
  );
  return res.status(403).json({ message: 'Access denied' });
};

// POST /api/expenses
const createExpense = async (req, res) => {
  try {
    const { tripId, category, amount, currency, description, date } = req.body;
    if (!tripId || !category || amount == null) {
      return res.status(400).json({ message: 'tripId, category, amount required' });
    }

    let trip;
    try {
      // Creating expenses: owner or accepted member (group budget), not random users.
      trip = await assertTripAccess(tripId, req.user);
    } catch (err) {
      if (err.code === 'trip.idor') return denyIdor(req, res, 'expense.create');
      return res.status(err.status || 400).json({ message: err.message });
    }

    const expense = await Expense.create({
      trip: tripId,
      user: req.user.userId,
      category,
      amount,
      currency: currency || trip.currency,
      description,
      date: date || new Date(),
    });

    const totals = await getExpenseTotals(tripId);
    res.status(201).json({ expense, totals });
  } catch (error) {
    return sendServerError(res, error);
  }
};

// GET /api/expenses?tripId=
const getExpenses = async (req, res) => {
  try {
    const { tripId, page = 1, limit = 50 } = req.query;
    if (!tripId) return res.status(400).json({ message: 'tripId is required' });

    let trip;
    try {
      trip = await assertTripAccess(tripId, req.user);
    } catch (err) {
      if (err.code === 'trip.idor') return denyIdor(req, res, 'expense.list');
      return res.status(err.status || 400).json({ message: err.message });
    }

    const expenses = await Expense.find({ trip: tripId })
      .sort({ date: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    const totals = await getExpenseTotals(tripId);
    const overBudget = totals.total > trip.budget;
    const paceWarning = checkPace(totals.total, trip);

    res.json({ expenses, totals, budget: trip.budget, overBudget, paceWarning });
  } catch (error) {
    return sendServerError(res, error);
  }
};

// DELETE /api/expenses/:id
const deleteExpense = async (req, res) => {
  try {
    const expense = await Expense.findById(req.params.id);
    if (!expense) return res.status(404).json({ message: 'Expense not found' });

    // The person who logged the expense, or the trip owner, may delete it.
    let trip;
    try {
      trip = await assertTripAccess(expense.trip, req.user);
    } catch {
      return denyIdor(req, res, 'expense.delete');
    }
    const isAuthor = expense.user.toString() === req.user.userId;
    const isTripOwner = trip.user.toString() === req.user.userId;
    if (!isAuthor && !isTripOwner) {
      return denyIdor(req, res, 'expense.delete');
    }

    await expense.deleteOne();
    res.json({ message: 'Expense deleted' });
  } catch (error) {
    return sendServerError(res, error);
  }
};

// GET /api/expenses/summary?tripId=
// IDOR fix: must pass assertTripAccess (owner / accepted member).
const getExpenseSummary = async (req, res) => {
  try {
    const { tripId } = req.query;
    if (!tripId) return res.status(400).json({ message: 'tripId is required' });

    let trip;
    try {
      trip = await assertTripAccess(tripId, req.user);
    } catch (err) {
      if (err.code === 'trip.idor') return denyIdor(req, res, 'expense.summary');
      return res.status(err.status || 400).json({ message: err.message });
    }

    const byCategory = await Expense.aggregate([
      { $match: { trip: trip._id } },
      { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } },
      { $sort: { total: -1 } },
    ]);

    const totals = await getExpenseTotals(tripId);

    res.json({
      byCategory,
      totals,
      budget: trip.budget,
      estimatedCost: trip.estimatedCost,
    });
  } catch (error) {
    return sendServerError(res, error);
  }
};

const getExpenseTotals = async (tripId) => {
  const result = await Expense.aggregate([
    { $match: { trip: new mongoose.Types.ObjectId(tripId) } },
    { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } },
  ]);
  return { total: result[0]?.total || 0, count: result[0]?.count || 0 };
};

const checkPace = (spent, trip) => {
  if (!trip.startDate || !trip.numDays) return null;
  const now = new Date();
  const start = new Date(trip.startDate);
  const daysElapsed = Math.max(1, Math.ceil((now - start) / 86400000));
  const dailyBudget = trip.budget / trip.numDays;
  const dailySpent = spent / daysElapsed;
  if (dailySpent > dailyBudget * 1.2) {
    return `Spending pace is ${Math.round((dailySpent / dailyBudget) * 100)}% of daily budget. Consider reducing expenses.`;
  }
  return null;
};

module.exports = { createExpense, getExpenses, deleteExpense, getExpenseSummary };
