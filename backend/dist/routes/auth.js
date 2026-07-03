"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../controllers/auth");
const auth_2 = require("../middleware/auth");
const router = (0, express_1.Router)();
// Routes for authentication endpoints
// Authenticate middleware is applied globally or on routes requiring state detection
router.post('/register', auth_1.register);
router.post('/login', auth_1.login);
router.post('/logout', auth_1.logout);
router.get('/me', auth_2.authenticate, auth_1.getMe);
exports.default = router;
