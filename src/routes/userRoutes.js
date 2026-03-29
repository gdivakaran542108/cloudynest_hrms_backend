const express = require('express');
const { getCurrentUserController } = require('../controllers/userController');
const { authenticate } = require('../middlewares/authMiddleware');

const router = express.Router();

router.get('/getUser',authenticate, getCurrentUserController);

module.exports = router;