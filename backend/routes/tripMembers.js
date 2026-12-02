const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { inviteMember, acceptInvite, updateContribution, getMembers } = require('../controllers/tripMemberController');

router.use(auth);

router.post('/invite', inviteMember);
router.post('/accept', acceptInvite);
router.put('/:id/contribution', updateContribution);
router.get('/', getMembers);

module.exports = router;
