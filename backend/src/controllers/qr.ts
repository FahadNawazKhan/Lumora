import { Request, Response } from 'express';
import QRCode from 'qrcode';
import { db } from '../config/db';

/**
 * Generate a QR code for an event.
 * Format can be requested as PNG image payload, JSON base64 data-url, or raw SVG.
 * Supports custom color styling via query parameters.
 */
export async function getEventQrCode(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const { format = 'png', theme = 'light' } = queryParams(req);

    // Verify event exists
    const event = await db.events.findById(id);
    if (!event) {
      res.status(404).json({ error: 'Event not found.' });
      return;
    }

    // Determine target URL redirecting guests to the frontend upload form
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    const uploadUrl = `${frontendUrl}/events/${id}/upload`;

    // Configure QR colors based on theme request
    const isDarkTheme = theme === 'dark';
    const qrOptions: any = {
      margin: 2,
      width: 400,
      color: {
        dark: isDarkTheme ? '#a855f7' : '#0a0a0c',  // Brand purple in dark mode, dark grey in light mode
        light: isDarkTheme ? '#121216' : '#ffffff'  // Dark background in dark mode, white in light mode
      }
    };

    if (format === 'svg') {
      // Export as vector SVG string
      const svgString = await QRCode.toString(uploadUrl, { ...qrOptions, type: 'svg' });
      res.setHeader('Content-Type', 'image/svg+xml');
      res.send(svgString);
    } else if (format === 'download') {
      // Force attachment download of PNG
      const pngBuffer = await QRCode.toBuffer(uploadUrl, qrOptions as any);
      res.setHeader('Content-Disposition', `attachment; filename="lumora-event-${id}-qr.png"`);
      res.setHeader('Content-Type', 'image/png');
      res.send(pngBuffer);
    } else {
      // Default: Return JSON containing base64 data URL
      const dataUrl = await QRCode.toDataURL(uploadUrl, qrOptions);
      res.json({
        url: uploadUrl,
        qrCodeDataUrl: dataUrl
      });
    }
  } catch (error) {
    console.error('QR code generation error:', error);
    res.status(500).json({ error: 'Internal server error generating QR code.' });
  }
}

// Helper to extract typed query params safely
function queryParams(req: Request) {
  const format = req.query.format as string;
  const theme = req.query.theme as string;
  return {
    format: ['png', 'svg', 'download'].includes(format) ? format : 'png',
    theme: ['light', 'dark'].includes(theme) ? theme : 'light'
  };
}
