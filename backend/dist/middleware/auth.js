"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authenticate = authenticate;
exports.requireAuth = requireAuth;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const db_1 = require("../config/db");
/**
 * Middleware to check authentication from HTTP-only cookies.
 * Extracts JWT token, verifies signature and expiration, and attaches the user details.
 */
async function authenticate(req, res, next) {
    const token = req.cookies?.token;
    if (!token) {
        next();
        return;
    }
    try {
        const jwtSecret = process.env.JWT_SECRET || 'lumora_development_secret_key_change_me_in_production';
        const decoded = jsonwebtoken_1.default.verify(token, jwtSecret);
        // Validate that the user exists in database
        const user = await db_1.db.users.findById(decoded.id);
        if (user) {
            req.user = {
                id: user.id,
                email: user.email,
                name: user.name
            };
        }
    }
    catch (error) {
        // Session token expired or invalid, clear request.user state
        console.debug('Invalid JWT authentication token:', error);
    }
    next();
}
/**
 * Guard middleware requiring authentication.
 * Rejects requests with 401 Unauthorized if request.user is not set.
 */
function requireAuth(req, res, next) {
    if (!req.user) {
        res.status(401).json({ error: 'Unauthorized. Authentication is required to access this resource.' });
        return;
    }
    next();
}
