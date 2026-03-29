const express = require('express');
const {
    verifyLoginController,
    forgotPasswordController,
    verifyOtpController,
    resetPasswordController,
    refreshTokenController
} = require('../controllers/authController');

const router = express.Router();


router.post('/login', verifyLoginController);
router.post('/forgotPassword', forgotPasswordController);
router.post('/verifyOtp', verifyOtpController);
router.post('/resetPassword', resetPasswordController);
router.post('/refresh-token', refreshTokenController);


module.exports = router;
