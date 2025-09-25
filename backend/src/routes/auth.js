const express = require('express');
const { login, register, adminLogin, getProfile, verifyToken, updateProfile, changePassword } = require('../controllers/authController');
const { auth } = require('../middleware/auth');
const { validateLogin, validateRegister, validateUserLogin } = require('../middleware/validation');

const router = express.Router();

// POST /api/auth/register - User registration
router.post('/register', validateRegister, register);

// POST /api/auth/login - User login
router.post('/login', validateUserLogin, login);

// POST /api/auth/admin/login - Admin login
router.post('/admin/login', adminLogin);

// GET /api/auth/profile
router.get('/profile', auth, getProfile);

// GET /api/auth/verify
router.get('/verify', auth, verifyToken);

// PUT /api/auth/update-profile
router.put('/update-profile', auth, updateProfile);

// PUT /api/auth/change-password
router.put('/change-password', auth, changePassword);

module.exports = router;
