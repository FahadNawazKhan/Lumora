"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getEventQrCode = getEventQrCode;
const qrcode_1 = __importDefault(require("qrcode"));
const db_1 = require("../config/db");
/**
 * Generate a QR code for an event.
 * Format can be requested as PNG image payload, JSON base64 data-url, or raw SVG.
 * Supports custom color styling via query parameters.
 */
async function getEventQrCode(req, res) {
    try {
        const { id } = req.params;
        const { format = 'png', theme = 'light' } = queryParams(req);
        // Verify event exists
        const event = await db_1.db.events.findById(id);
        if (!event) {
            res.status(404).json({ error: 'Event not found.' });
            return;
        }
        // Determine target URL redirecting guests to the frontend upload form
        const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
        const uploadUrl = `${frontendUrl}/events/${id}/upload`;
        // Configure QR colors based on theme request
        const isDarkTheme = theme === 'dark';
        const qrOptions = {
            margin: 2,
            width: 400,
            color: {
                dark: isDarkTheme ? '#a855f7' : '#0a0a0c', // Brand purple in dark mode, dark grey in light mode
                light: isDarkTheme ? '#121216' : '#ffffff' // Dark background in dark mode, white in light mode
            }
        };
        if (format === 'svg') {
            // Export as vector SVG string
            const svgString = await qrcode_1.default.toString(uploadUrl, { ...qrOptions, type: 'svg' });
            res.setHeader('Content-Type', 'image/svg+xml');
            res.send(svgString);
        }
        else if (format === 'download') {
            // Force attachment download of PNG
            const pngBuffer = await qrcode_1.default.toBuffer(uploadUrl, qrOptions);
            res.setHeader('Content-Disposition', `attachment; filename="lumora-event-${id}-qr.png"`);
            res.setHeader('Content-Type', 'image/png');
            res.send(pngBuffer);
        }
        else {
            // Default: Return JSON containing base64 data URL
            const dataUrl = await qrcode_1.default.toDataURL(uploadUrl, qrOptions);
            res.json({
                url: uploadUrl,
                qrCodeDataUrl: dataUrl
            });
        }
    }
    catch (error) {
        console.error('QR code generation error:', error);
        res.status(500).json({ error: 'Internal server error generating QR code.' });
    }
}
// Helper to extract typed query params safely
function queryParams(req) {
    const format = req.query.format;
    const theme = req.query.theme;
    return {
        format: ['png', 'svg', 'download'].includes(format) ? format : 'png',
        theme: ['light', 'dark'].includes(theme) ? theme : 'light'
    };
}
