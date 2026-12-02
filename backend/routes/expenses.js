const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { createExpense, getExpenses, deleteExpense, getExpenseSummary } = require('../controllers/expenseController');

router.use(auth);

router.post('/', createExpense);
router.get('/', getExpenses);
router.get('/summary', getExpenseSummary);
router.delete('/:id', deleteExpense);

module.exports = router;
