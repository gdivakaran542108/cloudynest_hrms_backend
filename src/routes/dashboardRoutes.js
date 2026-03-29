const express = require('express');

const { getTopStats } = require('../controllers/dashboardController');

const router = express.Router();

router.get('/topData',  getTopStats);

module.exports = router;