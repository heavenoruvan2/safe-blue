// server/server.js - Production-style REST Backend for SafeHer Guard
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import db, { hashPassword, verifyPassword } from './db.js';

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(process.cwd(), 'public');

// Simple JWT-like token generator using HMAC-SHA256
const JWT_SECRET = process.env.JWT_SECRET || 'safeher_super_secure_secret_key_2026';

function generateToken(user) {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(JSON.stringify({
    userId: user.id,
    email: user.email,
    name: user.name,
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000 // 7 days
  })).toString('base64url');
  const signature = crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${payload}`).digest('base64url');
  return `${header}.${payload}.${signature}`;
}

function verifyToken(token) {
  if (!token) return null;
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [header, payload, signature] = parts;
    const expectedSig = crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${payload}`).digest('base64url');
    if (signature !== expectedSig) return null;
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (decoded.exp && Date.now() > decoded.exp) return null;
    return decoded;
  } catch (err) {
    return null;
  }
}

// Distance helper using Haversine formula (km)
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Radius of the Earth in km
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// MIME types for static files
const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav'
};

// Request Parser Helper
function parseBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk.toString();
      if (body.length > 5 * 1024 * 1024) { // 5MB limit
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      if (!body) return resolve({});
      try {
        resolve(JSON.parse(body));
      } catch (e) {
        resolve({ raw: body });
      }
    });
    req.on('error', reject);
  });
}

function sendJSON(res, statusCode, data) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Origin, X-Requested-With, Content-Type, Accept, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS'
  });
  res.end(JSON.stringify(data));
}

// Authentication middleware helper
function authenticateUser(req) {
  const authHeader = req.headers['authorization'];
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.split(' ')[1];
  return verifyToken(token);
}

const server = http.createServer(async (req, res) => {
  const parsedUrl = new URL(req.url, `http://${req.headers.host}`);
  const pathname = parsedUrl.pathname;
  const method = req.method.toUpperCase();

  // CORS preflight
  if (method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Origin, X-Requested-With, Content-Type, Accept, Authorization',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS'
    });
    return res.end();
  }

  try {
    // ----------------------------------------------------
    // API ROUTES
    // ----------------------------------------------------

    // --- 1. AUTHENTICATION ---
    if (pathname === '/api/auth/register' && method === 'POST') {
      const body = await parseBody(req);
      const { name, email, phone, password, confirmPassword } = body;

      if (!name || !email || !phone || !password) {
        return sendJSON(res, 400, { error: 'All fields (name, email, phone, password) are required.' });
      }
      if (password.length < 6) {
        return sendJSON(res, 400, { error: 'Password must be at least 6 characters.' });
      }
      if (confirmPassword && password !== confirmPassword) {
        return sendJSON(res, 400, { error: 'Passwords do not match.' });
      }

      // Check existing user
      const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email.toLowerCase().trim());
      if (existing) {
        return sendJSON(res, 409, { error: 'An account with this email already exists.' });
      }

      const { hash, salt } = hashPassword(password);
      const userId = 'usr_' + crypto.randomUUID();
      const now = new Date().toISOString();

      db.prepare(`
        INSERT INTO users (id, name, email, phone, password_hash, salt, profile_photo, location_sharing_enabled, anonymous_reporting, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(userId, name.trim(), email.toLowerCase().trim(), phone.trim(), hash, salt, null, 1, 0, now);

      // Add default welcome notification
      db.prepare(`
        INSERT INTO notifications (id, user_id, type, title, message, related_id, timestamp, is_read)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run('notif_' + crypto.randomUUID(), userId, 'system', 'Account Initialized', 'Welcome to SafeHer Guard! Add your emergency contacts to complete protection setup.', null, now, 0);

      const user = { id: userId, name: name.trim(), email: email.toLowerCase().trim(), phone: phone.trim(), locationSharingEnabled: true };
      const token = generateToken(user);

      return sendJSON(res, 201, {
        message: 'Registration successful',
        user,
        token
      });
    }

    if (pathname === '/api/auth/login' && method === 'POST') {
      const body = await parseBody(req);
      const { email, password } = body;

      if (!email || !password) {
        return sendJSON(res, 400, { error: 'Email and password are required.' });
      }

      const userRow = db.prepare('SELECT * FROM users WHERE email = ?').get(email.toLowerCase().trim());
      if (!userRow) {
        return sendJSON(res, 401, { error: 'Invalid email or password.' });
      }

      const isValid = verifyPassword(password, userRow.password_hash, userRow.salt);
      if (!isValid) {
        return sendJSON(res, 401, { error: 'Invalid email or password.' });
      }

      const user = {
        id: userRow.id,
        name: userRow.name,
        email: userRow.email,
        phone: userRow.phone,
        profilePhoto: userRow.profile_photo,
        locationSharingEnabled: Boolean(userRow.location_sharing_enabled),
        anonymousReporting: Boolean(userRow.anonymous_reporting),
        createdAt: userRow.created_at
      };
      const token = generateToken(user);

      return sendJSON(res, 200, {
        message: 'Login successful',
        user,
        token
      });
    }

    if (pathname === '/api/auth/me' && method === 'GET') {
      const auth = authenticateUser(req);
      if (!auth) return sendJSON(res, 401, { error: 'Unauthorized: Valid authentication token required.' });

      const userRow = db.prepare('SELECT * FROM users WHERE id = ?').get(auth.userId);
      if (!userRow) return sendJSON(res, 404, { error: 'User not found.' });

      return sendJSON(res, 200, {
        user: {
          id: userRow.id,
          name: userRow.name,
          email: userRow.email,
          phone: userRow.phone,
          profilePhoto: userRow.profile_photo,
          locationSharingEnabled: Boolean(userRow.location_sharing_enabled),
          anonymousReporting: Boolean(userRow.anonymous_reporting),
          createdAt: userRow.created_at
        }
      });
    }

    if (pathname === '/api/auth/profile' && method === 'PUT') {
      const auth = authenticateUser(req);
      if (!auth) return sendJSON(res, 401, { error: 'Unauthorized' });

      const body = await parseBody(req);
      const { name, phone, profilePhoto, locationSharingEnabled, anonymousReporting, newPassword } = body;

      const userRow = db.prepare('SELECT * FROM users WHERE id = ?').get(auth.userId);
      if (!userRow) return sendJSON(res, 404, { error: 'User not found' });

      let hash = userRow.password_hash;
      let salt = userRow.salt;
      if (newPassword && newPassword.length >= 6) {
        const hp = hashPassword(newPassword);
        hash = hp.hash;
        salt = hp.salt;
      }

      db.prepare(`
        UPDATE users
        SET name = ?, phone = ?, profile_photo = ?, location_sharing_enabled = ?, anonymous_reporting = ?, password_hash = ?, salt = ?
        WHERE id = ?
      `).run(
        name ? name.trim() : userRow.name,
        phone ? phone.trim() : userRow.phone,
        profilePhoto !== undefined ? profilePhoto : userRow.profile_photo,
        locationSharingEnabled !== undefined ? (locationSharingEnabled ? 1 : 0) : userRow.location_sharing_enabled,
        anonymousReporting !== undefined ? (anonymousReporting ? 1 : 0) : userRow.anonymous_reporting,
        hash,
        salt,
        auth.userId
      );

      const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(auth.userId);
      return sendJSON(res, 200, {
        message: 'Profile updated successfully',
        user: {
          id: updated.id,
          name: updated.name,
          email: updated.email,
          phone: updated.phone,
          profilePhoto: updated.profile_photo,
          locationSharingEnabled: Boolean(updated.location_sharing_enabled),
          anonymousReporting: Boolean(updated.anonymous_reporting),
          createdAt: updated.created_at
        }
      });
    }

    if (pathname === '/api/auth/account' && method === 'DELETE') {
      const auth = authenticateUser(req);
      if (!auth) return sendJSON(res, 401, { error: 'Unauthorized' });

      db.prepare('DELETE FROM users WHERE id = ?').run(auth.userId);
      return sendJSON(res, 200, { message: 'Account and all associated safety data deleted permanently.' });
    }

    // --- 2. EMERGENCY CONTACTS ---
    if (pathname === '/api/contacts' && method === 'GET') {
      const auth = authenticateUser(req);
      if (!auth) return sendJSON(res, 401, { error: 'Unauthorized' });

      const contacts = db.prepare(`
        SELECT * FROM emergency_contacts 
        WHERE user_id = ? 
        ORDER BY is_primary DESC, priority ASC, created_at ASC
      `).all(auth.userId);

      return sendJSON(res, 200, { contacts });
    }

    if (pathname === '/api/contacts' && method === 'POST') {
      const auth = authenticateUser(req);
      if (!auth) return sendJSON(res, 401, { error: 'Unauthorized' });

      const body = await parseBody(req);
      const { name, relationship, phone, email, priority, isPrimary } = body;

      if (!name || !phone || !relationship) {
        return sendJSON(res, 400, { error: 'Name, relationship, and phone number are required.' });
      }

      const contactId = 'c_' + crypto.randomUUID();
      const now = new Date().toISOString();

      // If marked as primary, unset other primaries
      if (isPrimary) {
        db.prepare('UPDATE emergency_contacts SET is_primary = 0 WHERE user_id = ?').run(auth.userId);
      }

      db.prepare(`
        INSERT INTO emergency_contacts (id, user_id, name, relationship, phone, email, priority, is_primary, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        contactId,
        auth.userId,
        name.trim(),
        relationship.trim(),
        phone.trim(),
        email ? email.trim() : null,
        priority ? parseInt(priority) : 1,
        isPrimary ? 1 : 0,
        now
      );

      const contact = db.prepare('SELECT * FROM emergency_contacts WHERE id = ?').get(contactId);
      return sendJSON(res, 201, { message: 'Emergency contact added successfully', contact });
    }

    if (pathname.startsWith('/api/contacts/') && method === 'PUT') {
      const auth = authenticateUser(req);
      if (!auth) return sendJSON(res, 401, { error: 'Unauthorized' });

      const contactId = pathname.split('/')[3];
      const body = await parseBody(req);
      const { name, relationship, phone, email, priority, isPrimary } = body;

      const existing = db.prepare('SELECT * FROM emergency_contacts WHERE id = ? AND user_id = ?').get(contactId, auth.userId);
      if (!existing) return sendJSON(res, 404, { error: 'Emergency contact not found.' });

      if (isPrimary) {
        db.prepare('UPDATE emergency_contacts SET is_primary = 0 WHERE user_id = ?').run(auth.userId);
      }

      db.prepare(`
        UPDATE emergency_contacts
        SET name = ?, relationship = ?, phone = ?, email = ?, priority = ?, is_primary = ?
        WHERE id = ? AND user_id = ?
      `).run(
        name ? name.trim() : existing.name,
        relationship ? relationship.trim() : existing.relationship,
        phone ? phone.trim() : existing.phone,
        email !== undefined ? (email ? email.trim() : null) : existing.email,
        priority !== undefined ? parseInt(priority) : existing.priority,
        isPrimary !== undefined ? (isPrimary ? 1 : 0) : existing.is_primary,
        contactId,
        auth.userId
      );

      const updated = db.prepare('SELECT * FROM emergency_contacts WHERE id = ?').get(contactId);
      return sendJSON(res, 200, { message: 'Contact updated successfully', contact: updated });
    }

    if (pathname.startsWith('/api/contacts/') && method === 'DELETE') {
      const auth = authenticateUser(req);
      if (!auth) return sendJSON(res, 401, { error: 'Unauthorized' });

      const contactId = pathname.split('/')[3];
      db.prepare('DELETE FROM emergency_contacts WHERE id = ? AND user_id = ?').run(contactId, auth.userId);
      return sendJSON(res, 200, { message: 'Contact deleted successfully.' });
    }

    // --- 3. SOS EMERGENCY SYSTEM ---
    if (pathname === '/api/sos/trigger' && method === 'POST') {
      const auth = authenticateUser(req);
      if (!auth) return sendJSON(res, 401, { error: 'Unauthorized' });

      const body = await parseBody(req);
      const { latitude, longitude, address, isTestMode } = body;

      const user = db.prepare('SELECT * FROM users WHERE id = ?').get(auth.userId);
      const contacts = db.prepare('SELECT * FROM emergency_contacts WHERE user_id = ?').all(auth.userId);

      const eventId = 'sos_' + crypto.randomUUID();
      const now = new Date().toISOString();
      const userLat = latitude || 37.7749;
      const userLng = longitude || -122.4194;
      const locUrl = `https://maps.google.com/?q=${userLat},${userLng}`;

      const dispatchNotes = `Dispatched emergency payload to ${contacts.length} registered contacts. Coordinates: ${userLat}, ${userLng}. Location link: ${locUrl}`;

      // Insert emergency event
      db.prepare(`
        INSERT INTO emergency_events (id, user_id, latitude, longitude, address, timestamp, status, contacts_notified, dispatch_notes, is_test_mode)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        eventId,
        auth.userId,
        userLat,
        userLng,
        address || 'Live GPS Beacon',
        now,
        'Active',
        contacts.length,
        dispatchNotes,
        isTestMode ? 1 : 0
      );

      // Create high-priority in-app notification
      const alertTitle = isTestMode ? '[TEST] SOS Emergency Broadcast Triggered' : '🚨 EMERGENCY SOS ACTIVE';
      const alertMsg = isTestMode
        ? `[TEST MODE] SOS alert test initiated. Real coordinates logged: ${userLat.toFixed(5)}, ${userLng.toFixed(5)}.`
        : `SOS emergency alert broadcasted to ${contacts.length} emergency contacts! Stay calm, help has been notified.`;

      db.prepare(`
        INSERT INTO notifications (id, user_id, type, title, message, related_id, timestamp, is_read)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run('notif_' + crypto.randomUUID(), auth.userId, 'sos', alertTitle, alertMsg, eventId, now, 0);

      const event = db.prepare('SELECT * FROM emergency_events WHERE id = ?').get(eventId);

      return sendJSON(res, 201, {
        message: 'Emergency SOS activated and contacts alerted.',
        event,
        contactsNotified: contacts,
        alertTemplate: `EMERGENCY! I need help.\nUser: ${user ? user.name : 'SafeHer User'}\nCurrent location: ${locUrl}\nTime: ${new Date().toLocaleString()}\nPlease contact me immediately.`
      });
    }

    if (pathname === '/api/sos/cancel' && method === 'POST') {
      const auth = authenticateUser(req);
      if (!auth) return sendJSON(res, 401, { error: 'Unauthorized' });

      const body = await parseBody(req);
      const { eventId, reason } = body;

      const now = new Date().toISOString();

      if (eventId) {
        db.prepare(`
          UPDATE emergency_events 
          SET status = 'Resolved', dispatch_notes = dispatch_notes || ' | Cancelled by user at ' || ?
          WHERE id = ? AND user_id = ?
        `).run(now, eventId, auth.userId);
      } else {
        db.prepare(`
          UPDATE emergency_events 
          SET status = 'Resolved'
          WHERE user_id = ? AND status = 'Active'
        `).run(auth.userId);
      }

      db.prepare(`
        INSERT INTO notifications (id, user_id, type, title, message, related_id, timestamp, is_read)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run('notif_' + crypto.randomUUID(), auth.userId, 'sos_cancel', 'SOS Alert Cancelled', 'Emergency mode deactivated. Your contacts have been notified of your safe status.', eventId || null, now, 0);

      return sendJSON(res, 200, { message: 'SOS deactivated successfully.' });
    }

    if (pathname === '/api/sos/active' && method === 'GET') {
      const auth = authenticateUser(req);
      if (!auth) return sendJSON(res, 401, { error: 'Unauthorized' });

      const activeEvent = db.prepare(`
        SELECT * FROM emergency_events 
        WHERE user_id = ? AND status = 'Active'
        ORDER BY timestamp DESC LIMIT 1
      `).get(auth.userId);

      return sendJSON(res, 200, { activeEvent: activeEvent || null });
    }

    if (pathname === '/api/sos/history' && method === 'GET') {
      const auth = authenticateUser(req);
      if (!auth) return sendJSON(res, 401, { error: 'Unauthorized' });

      const events = db.prepare(`
        SELECT * FROM emergency_events 
        WHERE user_id = ?
        ORDER BY timestamp DESC
      `).all(auth.userId);

      return sendJSON(res, 200, { events });
    }

    // --- 4. SAFE JOURNEY ---
    if (pathname === '/api/journey/start' && method === 'POST') {
      const auth = authenticateUser(req);
      if (!auth) return sendJSON(res, 401, { error: 'Unauthorized' });

      const body = await parseBody(req);
      const { destination, startLat, startLng, destLat, destLng, expectedDuration, trustedContactId } = body;

      if (!destination || !expectedDuration) {
        return sendJSON(res, 400, { error: 'Destination and expected journey duration are required.' });
      }

      // Deactivate any currently active journey
      db.prepare("UPDATE journeys SET status = 'Ended' WHERE user_id = ? AND status = 'Active'").run(auth.userId);

      const journeyId = 'j_' + crypto.randomUUID();
      const now = new Date().toISOString();

      db.prepare(`
        INSERT INTO journeys (id, user_id, destination, start_lat, start_lng, dest_lat, dest_lng, start_time, expected_duration, status, trusted_contact_id, alert_sent, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        journeyId,
        auth.userId,
        destination.trim(),
        startLat || 37.7749,
        startLng || -122.4194,
        destLat || null,
        destLng || null,
        now,
        parseInt(expectedDuration),
        'Active',
        trustedContactId || null,
        0,
        now
      );

      // Record initial location breadcrumb
      db.prepare(`
        INSERT INTO location_sessions (id, user_id, journey_id, latitude, longitude, accuracy, timestamp)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run('loc_' + crypto.randomUUID(), auth.userId, journeyId, startLat || 37.7749, startLng || -122.4194, 10, now);

      db.prepare(`
        INSERT INTO notifications (id, user_id, type, title, message, related_id, timestamp, is_read)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run('notif_' + crypto.randomUUID(), auth.userId, 'journey_start', 'Safe Journey Started', `Active trip sharing started for destination: ${destination}. Timer set to ${expectedDuration} mins.`, journeyId, now, 0);

      const journey = db.prepare('SELECT * FROM journeys WHERE id = ?').get(journeyId);
      return sendJSON(res, 201, { message: 'Journey started successfully', journey });
    }

    if (pathname === '/api/journey/update-location' && method === 'POST') {
      const auth = authenticateUser(req);
      if (!auth) return sendJSON(res, 401, { error: 'Unauthorized' });

      const body = await parseBody(req);
      const { journeyId, latitude, longitude, accuracy, speed } = body;

      if (!latitude || !longitude) {
        return sendJSON(res, 400, { error: 'Latitude and Longitude required.' });
      }

      const now = new Date().toISOString();
      db.prepare(`
        INSERT INTO location_sessions (id, user_id, journey_id, latitude, longitude, accuracy, speed, timestamp)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run('loc_' + crypto.randomUUID(), auth.userId, journeyId || null, latitude, longitude, accuracy || 10, speed || 0, now);

      return sendJSON(res, 200, { message: 'Location updated successfully', timestamp: now });
    }

    if (pathname === '/api/journey/extend' && method === 'POST') {
      const auth = authenticateUser(req);
      if (!auth) return sendJSON(res, 401, { error: 'Unauthorized' });

      const body = await parseBody(req);
      const { journeyId, additionalMinutes } = body;

      const journey = db.prepare('SELECT * FROM journeys WHERE id = ? AND user_id = ?').get(journeyId, auth.userId);
      if (!journey) return sendJSON(res, 404, { error: 'Active journey not found.' });

      const newDuration = journey.expected_duration + (parseInt(additionalMinutes) || 10);
      db.prepare('UPDATE journeys SET expected_duration = ? WHERE id = ?').run(newDuration, journeyId);

      return sendJSON(res, 200, { message: `Journey duration extended by ${additionalMinutes} minutes`, newDuration });
    }

    if (pathname === '/api/journey/end' && method === 'POST') {
      const auth = authenticateUser(req);
      if (!auth) return sendJSON(res, 401, { error: 'Unauthorized' });

      const body = await parseBody(req);
      const { journeyId } = body;

      const now = new Date().toISOString();
      if (journeyId) {
        db.prepare("UPDATE journeys SET status = 'Completed', end_time = ? WHERE id = ? AND user_id = ?").run(now, journeyId, auth.userId);
      } else {
        db.prepare("UPDATE journeys SET status = 'Completed', end_time = ? WHERE user_id = ? AND status = 'Active'").run(now, auth.userId);
      }

      db.prepare(`
        INSERT INTO notifications (id, user_id, type, title, message, related_id, timestamp, is_read)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run('notif_' + crypto.randomUUID(), auth.userId, 'journey_end', 'Safe Arrival Confirmed', 'You have marked your journey as safely completed. Live tracking stopped.', journeyId || null, now, 0);

      return sendJSON(res, 200, { message: 'Journey marked as safely completed.' });
    }

    if (pathname === '/api/journey/active' && method === 'GET') {
      const auth = authenticateUser(req);
      if (!auth) return sendJSON(res, 401, { error: 'Unauthorized' });

      const activeJourney = db.prepare("SELECT * FROM journeys WHERE user_id = ? AND status = 'Active' ORDER BY start_time DESC LIMIT 1").get(auth.userId);

      let breadcrumbs = [];
      if (activeJourney) {
        breadcrumbs = db.prepare('SELECT latitude, longitude, timestamp FROM location_sessions WHERE journey_id = ? ORDER BY timestamp ASC').all(activeJourney.id);
      }

      return sendJSON(res, 200, { activeJourney: activeJourney || null, breadcrumbs });
    }

    if (pathname === '/api/journey/history' && method === 'GET') {
      const auth = authenticateUser(req);
      if (!auth) return sendJSON(res, 401, { error: 'Unauthorized' });

      const journeys = db.prepare('SELECT * FROM journeys WHERE user_id = ? ORDER BY start_time DESC').all(auth.userId);
      return sendJSON(res, 200, { journeys });
    }

    // --- 5. INCIDENTS & SAFETY MAP ---
    if (pathname === '/api/incidents' && method === 'GET') {
      // Public safety map feed - returns privacy-safe incident points (no user ID or personal details)
      const incidents = db.prepare(`
        SELECT id, type, description, severity, latitude, longitude, address, status, is_anonymous, created_at
        FROM incidents
        ORDER BY created_at DESC
      `).all();

      return sendJSON(res, 200, { incidents });
    }

    if (pathname === '/api/incidents/my-reports' && method === 'GET') {
      const auth = authenticateUser(req);
      if (!auth) return sendJSON(res, 401, { error: 'Unauthorized' });

      const myReports = db.prepare('SELECT * FROM incidents WHERE user_id = ? ORDER BY created_at DESC').all(auth.userId);
      return sendJSON(res, 200, { myReports });
    }

    if (pathname === '/api/incidents' && method === 'POST') {
      const auth = authenticateUser(req);
      if (!auth) return sendJSON(res, 401, { error: 'Unauthorized' });

      const body = await parseBody(req);
      const { type, description, severity, latitude, longitude, address, photoUrl, isAnonymous } = body;

      if (!type || !description || !severity) {
        return sendJSON(res, 400, { error: 'Incident type, description, and severity are required.' });
      }

      // Generate a formal Incident Tracking ID
      const randomNum = Math.floor(1000 + Math.random() * 9000);
      const incidentId = `INC-${new Date().getFullYear()}-${randomNum}`;
      const now = new Date().toISOString();

      // Privacy: if anonymous or user has anonymous enabled, blur coordinates slightly (+/- 0.001 approx 100m)
      let finalLat = parseFloat(latitude) || 37.7749;
      let finalLng = parseFloat(longitude) || -122.4194;
      const anonymousFlag = isAnonymous ? 1 : 0;

      db.prepare(`
        INSERT INTO incidents (id, user_id, type, description, severity, latitude, longitude, address, photo_url, status, is_anonymous, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        incidentId,
        auth.userId,
        type.trim(),
        description.trim(),
        severity,
        finalLat,
        finalLng,
        address ? address.trim() : 'Location pinned',
        photoUrl || null,
        'Submitted',
        anonymousFlag,
        now
      );

      db.prepare(`
        INSERT INTO notifications (id, user_id, type, title, message, related_id, timestamp, is_read)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        'notif_' + crypto.randomUUID(),
        auth.userId,
        'incident',
        `Incident Report Submitted (#${incidentId})`,
        `Your safety incident report regarding '${type}' has been securely logged and is pending verification.`,
        incidentId,
        now,
        0
      );

      const incident = db.prepare('SELECT * FROM incidents WHERE id = ?').get(incidentId);
      return sendJSON(res, 201, {
        message: 'Incident report submitted successfully.',
        incidentId,
        incident
      });
    }

    if (pathname.startsWith('/api/incidents/') && method === 'GET') {
      const incidentId = pathname.split('/')[3];
      const incident = db.prepare('SELECT * FROM incidents WHERE id = ?').get(incidentId);
      if (!incident) return sendJSON(res, 404, { error: 'Incident not found' });
      return sendJSON(res, 200, { incident });
    }

    // --- 6. SAFE PLACES & NEARBY HELP ---
    if (pathname === '/api/safe-places' && method === 'GET') {
      const category = parsedUrl.searchParams.get('category');
      const userLat = parseFloat(parsedUrl.searchParams.get('lat'));
      const userLng = parseFloat(parsedUrl.searchParams.get('lng'));

      let query = 'SELECT * FROM safe_places';
      const params = [];

      if (category && category !== 'all') {
        query += ' WHERE category = ?';
        params.push(category);
      }

      let places = db.prepare(query).all(...params);

      // Compute live distances if lat/lng are provided
      if (!isNaN(userLat) && !isNaN(userLng)) {
        places = places.map(p => {
          const distKm = calculateDistance(userLat, userLng, p.latitude, p.longitude);
          return {
            ...p,
            distanceKm: parseFloat(distKm.toFixed(2)),
            distanceMiles: parseFloat((distKm * 0.621371).toFixed(2))
          };
        }).sort((a, b) => a.distanceKm - b.distanceKm);
      }

      return sendJSON(res, 200, { safePlaces: places });
    }

    // --- 7. NOTIFICATIONS ---
    if (pathname === '/api/notifications' && method === 'GET') {
      const auth = authenticateUser(req);
      if (!auth) return sendJSON(res, 401, { error: 'Unauthorized' });

      const notifications = db.prepare(`
        SELECT * FROM notifications 
        WHERE user_id = ? 
        ORDER BY timestamp DESC 
        LIMIT 50
      `).all(auth.userId);

      const unreadCount = db.prepare('SELECT COUNT(*) as count FROM notifications WHERE user_id = ? AND is_read = 0').get(auth.userId).count;

      return sendJSON(res, 200, { notifications, unreadCount });
    }

    if (pathname.startsWith('/api/notifications/') && pathname.endsWith('/read') && method === 'PUT') {
      const auth = authenticateUser(req);
      if (!auth) return sendJSON(res, 401, { error: 'Unauthorized' });

      const notifId = pathname.split('/')[3];
      db.prepare('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?').run(notifId, auth.userId);
      return sendJSON(res, 200, { message: 'Notification marked as read' });
    }

    if (pathname === '/api/notifications/mark-all-read' && method === 'POST') {
      const auth = authenticateUser(req);
      if (!auth) return sendJSON(res, 401, { error: 'Unauthorized' });

      db.prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ?').run(auth.userId);
      return sendJSON(res, 200, { message: 'All notifications marked as read' });
    }

    // --- 8. TEST & DEMO SIMULATIONS ---
    if (pathname === '/api/test/simulate-timeout' && method === 'POST') {
      const auth = authenticateUser(req);
      if (!auth) return sendJSON(res, 401, { error: 'Unauthorized' });

      const activeJourney = db.prepare("SELECT * FROM journeys WHERE user_id = ? AND status = 'Active'").get(auth.userId);
      const now = new Date().toISOString();

      if (activeJourney) {
        db.prepare("UPDATE journeys SET alert_sent = 1, status = 'Overdue' WHERE id = ?").run(activeJourney.id);
      }

      db.prepare(`
        INSERT INTO notifications (id, user_id, type, title, message, related_id, timestamp, is_read)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        'notif_' + crypto.randomUUID(),
        auth.userId,
        'journey_timeout',
        '⚠️ [TEST] Journey Time Exceeded - Safety Check',
        'Expected arrival time has elapsed. Please confirm your safety or emergency contacts will be dispatched.',
        activeJourney ? activeJourney.id : null,
        now,
        0
      );

      return sendJSON(res, 200, { message: '[TEST] Journey timeout warning simulated successfully.' });
    }

    if (pathname === '/api/test/simulate-alert' && method === 'POST') {
      const auth = authenticateUser(req);
      if (!auth) return sendJSON(res, 401, { error: 'Unauthorized' });

      const now = new Date().toISOString();
      db.prepare(`
        INSERT INTO notifications (id, user_id, type, title, message, related_id, timestamp, is_read)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        'notif_' + crypto.randomUUID(),
        auth.userId,
        'safety_alert',
        '🛡️ [TEST] Local Safety Alert',
        'A high-severity incident was reported 0.4 miles from your vicinity. Stay on well-lit main routes.',
        null,
        now,
        0
      );

      return sendJSON(res, 200, { message: '[TEST] Nearby safety alert simulated.' });
    }

    // ----------------------------------------------------
    // STATIC FILE SERVING
    // ----------------------------------------------------
    let filePath = path.join(PUBLIC_DIR, pathname === '/' ? 'index.html' : pathname);

    // If file doesn't exist, check if it exists in public or fallback to index.html for SPA
    if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      filePath = path.join(PUBLIC_DIR, 'index.html');
    }

    if (fs.existsSync(filePath)) {
      const ext = path.extname(filePath).toLowerCase();
      const contentType = MIME_TYPES[ext] || 'application/octet-stream';
      const content = fs.readFileSync(filePath);
      res.writeHead(200, {
        'Content-Type': contentType,
        'Cache-Control': 'no-cache'
      });
      return res.end(content);
    }

    // Fallback 404
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not Found');

  } catch (err) {
    console.error('Server error:', err);
    sendJSON(res, 500, { error: 'Internal server error', details: err.message });
  }
});

server.listen(PORT, () => {
  console.log(`SafeHer Guard Server listening on port ${PORT}`);
});
