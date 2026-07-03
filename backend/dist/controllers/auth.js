"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.register = register;
exports.login = login;
exports.logout = logout;
exports.getMe = getMe;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const zod_1 = require("zod");
const db_1 = require("../config/db");
// Zod schemas for payload validation
const RegisterSchema = zod_1.z.object({
    name: zod_1.z.string().min(2, 'Name must be at least 2 characters'),
    email: zod_1.z.string().email('Invalid email address'),
    password: zod_1.z.string()
        .min(8, 'Password must be at least 8 characters long')
        .max(128, 'Password must be under 128 characters')
});
const LoginSchema = zod_1.z.object({
    email: zod_1.z.string().email('Invalid email address'),
    password: zod_1.z.string()
});
const COOKIE_NAME = 'token';
const JWT_EXPIRES_IN = '7d';
const COOKIE_MAX_AGE = 7 * 24 * 60 * 60 * 1000; // 7 days in milliseconds
// Helper to generate and set token cookie
function setAuthCookie(res, userPayload) {
    const secret = process.env.JWT_SECRET || 'lumora_development_secret_key_change_me_in_production';
    const token = jsonwebtoken_1.default.sign(userPayload, secret, { expiresIn: JWT_EXPIRES_IN });
    res.cookie(COOKIE_NAME, token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: COOKIE_MAX_AGE,
        path: '/'
    });
}
/**
 * Register a new host user account.
 */
async function register(req, res) {
    try {
        // Validate request body
        const validated = RegisterSchema.parse(req.body);
        // Check if user already exists
        const existingUser = await db_1.db.users.findOne({ email: validated.email });
        if (existingUser) {
            res.status(400).json({ error: 'An account with this email address already exists.' });
            return;
        }
        // Hash password (10 rounds of salt)
        const salt = await bcryptjs_1.default.genSalt(10);
        const hashedPassword = await bcryptjs_1.default.hash(validated.password, salt);
        // Create user in database (defaults to free plan)
        const user = await db_1.db.users.create({
            name: validated.name,
            email: validated.email,
            password: hashedPassword,
            plan: 'free'
        });
        // Set HTTPOnly cookie
        setAuthCookie(res, { id: user.id, email: user.email, name: user.name });
        // Respond with user details (excluding password)
        res.status(201).json({
            message: 'Account registered successfully.',
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                plan: user.plan,
                createdAt: user.createdAt
            }
        });
    }
    catch (error) {
        if (error instanceof zod_1.z.ZodError) {
            res.status(400).json({ error: error.errors[0].message });
        }
        else {
            console.error('Registration error:', error);
            res.status(500).json({ error: 'Internal server error during registration.' });
        }
    }
}
/**
 * Log in an existing host user.
 */
async function login(req, res) {
    try {
        // Validate request body
        const validated = LoginSchema.parse(req.body);
        // Find user
        const user = await db_1.db.users.findOne({ email: validated.email });
        if (!user || !user.password) {
            res.status(401).json({ error: 'Invalid email or password combination.' });
            return;
        }
        // Verify password
        const isMatch = await bcryptjs_1.default.compare(validated.password, user.password);
        if (!isMatch) {
            res.status(401).json({ error: 'Invalid email or password combination.' });
            return;
        }
        // Set HTTPOnly cookie
        setAuthCookie(res, { id: user.id, email: user.email, name: user.name });
        res.json({
            message: 'Logged in successfully.',
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                plan: user.plan,
                createdAt: user.createdAt
            }
        });
    }
    catch (error) {
        if (error instanceof zod_1.z.ZodError) {
            res.status(400).json({ error: error.errors[0].message });
        }
        else {
            console.error('Login error:', error);
            res.status(500).json({ error: 'Internal server error during login.' });
        }
    }
}
/**
 * Log out user (clears cookie).
 */
async function logout(req, res) {
    res.clearCookie(COOKIE_NAME, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/'
    });
    res.json({ message: 'Logged out successfully.' });
}
/**
 * Get current authenticated user details.
 */
async function getMe(req, res) {
    if (!req.user) {
        res.status(401).json({ user: null });
        return;
    }
    res.json({ user: req.user });
}
