const express = require('express');
const { authenticate, authorize } = require('../middlewares/authMiddleware');

const authRoutes = require('./authRoutes');
const dashboardRoutes = require('./dashboardRoutes');
const organisationRoutes = require('./organisationRoutes');
const employeeRoutes = require('./employeeRoutes');
const userRoutes = require('./userRoutes');

const router = express.Router();

router.use('/auth', authRoutes);
router.use('/dashboard', authenticate, authorize('SUPER_ADMIN', 'ORGANISATION'), dashboardRoutes);
router.use('/emp', authenticate, authorize('SUPER_ADMIN', 'ORGANISATION'), employeeRoutes);
router.use('/org', authenticate, authorize('SUPER_ADMIN'), organisationRoutes);
router.use('/users', userRoutes);   

module.exports = router;
