// server/db.js - Real SQLite Database persistence with Node 22 DatabaseSync
import { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs';

const DB_PATH = path.join(process.cwd(), 'safeher.sqlite');
const db = new DatabaseSync(DB_PATH);

// Initialize schema
db.exec(`
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    phone TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    salt TEXT NOT NULL,
    profile_photo TEXT,
    location_sharing_enabled INTEGER DEFAULT 1,
    anonymous_reporting INTEGER DEFAULT 0,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS emergency_contacts (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    name TEXT NOT NULL,
    relationship TEXT NOT NULL,
    phone TEXT NOT NULL,
    email TEXT,
    priority INTEGER DEFAULT 1,
    is_primary INTEGER DEFAULT 0,
    created_at TEXT NOT NULL,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS incidents (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    type TEXT NOT NULL,
    description TEXT NOT NULL,
    severity TEXT NOT NULL,
    latitude REAL NOT NULL,
    longitude REAL NOT NULL,
    address TEXT,
    photo_url TEXT,
    status TEXT DEFAULT 'Submitted',
    is_anonymous INTEGER DEFAULT 0,
    created_at TEXT NOT NULL,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS journeys (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    destination TEXT NOT NULL,
    start_lat REAL NOT NULL,
    start_lng REAL NOT NULL,
    dest_lat REAL,
    dest_lng REAL,
    start_time TEXT NOT NULL,
    end_time TEXT,
    expected_duration INTEGER NOT NULL,
    status TEXT DEFAULT 'Active',
    trusted_contact_id TEXT,
    alert_sent INTEGER DEFAULT 0,
    created_at TEXT NOT NULL,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS location_sessions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    journey_id TEXT,
    latitude REAL NOT NULL,
    longitude REAL NOT NULL,
    accuracy REAL,
    speed REAL,
    timestamp TEXT NOT NULL,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS emergency_events (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    latitude REAL NOT NULL,
    longitude REAL NOT NULL,
    address TEXT,
    timestamp TEXT NOT NULL,
    status TEXT DEFAULT 'Active',
    contacts_notified INTEGER DEFAULT 0,
    dispatch_notes TEXT,
    is_test_mode INTEGER DEFAULT 0,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS notifications (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    type TEXT NOT NULL,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    related_id TEXT,
    timestamp TEXT NOT NULL,
    is_read INTEGER DEFAULT 0,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS safe_places (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    type TEXT NOT NULL,
    category TEXT NOT NULL,
    address TEXT NOT NULL,
    phone TEXT NOT NULL,
    latitude REAL NOT NULL,
    longitude REAL NOT NULL,
    is_verified INTEGER DEFAULT 1,
    open_24h INTEGER DEFAULT 1
  );
`);

// Password hashing utility using PBKDF2
export function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.pbkdf2Sync(password, salt, 10000, 64, 'sha512').toString('hex');
  return { hash, salt };
}

export function verifyPassword(password, hash, salt) {
  const newHash = crypto.pbkdf2Sync(password, salt, 10000, 64, 'sha512').toString('hex');
  return newHash === hash;
}

// Seed Safe Places (Police stations, 24/7 Hospitals, Women Help Centers, Fire Stations)
const checkSafePlaces = db.prepare('SELECT COUNT(*) as count FROM safe_places').get();
if (checkSafePlaces.count === 0) {
  const insertPlace = db.prepare(`
    INSERT INTO safe_places (id, name, type, category, address, phone, latitude, longitude, is_verified, open_24h)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const initialPlaces = [
    {
      id: 'sp-1',
      name: 'Central Police Station & Women Safety Cell',
      type: 'Police Station',
      category: 'police',
      address: '100 Metro Plaza, Civic Center',
      phone: '911 / +1-800-799-7233',
      latitude: 37.7749,
      longitude: -122.4194,
      is_verified: 1,
      open_24h: 1
    },
    {
      id: 'sp-2',
      name: 'City General Hospital & Emergency Trauma',
      type: 'Hospital',
      category: 'hospital',
      address: '750 Healthcare Blvd',
      phone: '+1-555-911-4357',
      latitude: 37.7833,
      longitude: -122.4167,
      is_verified: 1,
      open_24h: 1
    },
    {
      id: 'sp-3',
      name: 'Women Safe Haven & Crisis Response Center',
      type: 'Safe Place',
      category: 'safe_place',
      address: '324 Sanctuary Way',
      phone: '+1-800-656-4673',
      latitude: 37.7699,
      longitude: -122.4467,
      is_verified: 1,
      open_24h: 1
    },
    {
      id: 'sp-4',
      name: 'Downtown Fire & Rescue Station #4',
      type: 'Fire Station',
      category: 'fire_station',
      address: '500 Market Street',
      phone: '+1-555-347-3800',
      latitude: 37.7892,
      longitude: -122.4014,
      is_verified: 1,
      open_24h: 1
    },
    {
      id: 'sp-5',
      name: 'University Campus Safety & Escort Station',
      type: 'Safe Place',
      category: 'safe_place',
      address: 'Campus West Gate, Station 2',
      phone: '+1-555-867-5309',
      latitude: 37.7600,
      longitude: -122.4350,
      is_verified: 1,
      open_24h: 1
    },
    {
      id: 'sp-6',
      name: 'Northside Community Hospital ER',
      type: 'Hospital',
      category: 'hospital',
      address: '1200 North Parkway',
      phone: '+1-555-444-2200',
      latitude: 37.7950,
      longitude: -122.4250,
      is_verified: 1,
      open_24h: 1
    },
    {
      id: 'sp-7',
      name: 'Metro Transit Police Patrol Hub',
      type: 'Police Station',
      category: 'police',
      address: 'Grand Central Station Lower Concourse',
      phone: '+1-555-872-6748',
      latitude: 37.7850,
      longitude: -122.4080,
      is_verified: 1,
      open_24h: 1
    }
  ];

  for (const place of initialPlaces) {
    insertPlace.run(
      place.id,
      place.name,
      place.type,
      place.category,
      place.address,
      place.phone,
      place.latitude,
      place.longitude,
      place.is_verified,
      place.open_24h
    );
  }
}

// Seed Demo User
const checkUser = db.prepare('SELECT COUNT(*) as count FROM users WHERE email = ?').get('sarah@example.com');
if (checkUser.count === 0) {
  const { hash, salt } = hashPassword('SafePass123!');
  const userId = 'usr_sarah_demo_01';
  const now = new Date().toISOString();

  db.prepare(`
    INSERT INTO users (id, name, email, phone, password_hash, salt, profile_photo, location_sharing_enabled, anonymous_reporting, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    userId,
    'Sarah Jenkins',
    'sarah@example.com',
    '+1 (555) 234-5678',
    hash,
    salt,
    'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150',
    1,
    0,
    now
  );

  // Seed Emergency Contacts for Demo User
  const insertContact = db.prepare(`
    INSERT INTO emergency_contacts (id, user_id, name, relationship, phone, email, priority, is_primary, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertContact.run('c-1', userId, 'Elena Jenkins', 'Mother', '+1 (555) 892-1201', 'elena.j@example.com', 1, 1, now);
  insertContact.run('c-2', userId, 'Marcus Vance', 'Guardian / Brother', '+1 (555) 438-9920', 'marcus.v@example.com', 2, 0, now);
  insertContact.run('c-3', userId, 'Maya Lin', 'Best Friend', '+1 (555) 761-3419', 'maya.lin@example.com', 3, 0, now);

  // Seed Initial Notifications
  const insertNotif = db.prepare(`
    INSERT INTO notifications (id, user_id, type, title, message, related_id, timestamp, is_read)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertNotif.run(
    'notif-1',
    userId,
    'system',
    'Welcome to SafeHer Guard',
    'Your personal safety network is activated. Remember to keep emergency contacts updated.',
    null,
    now,
    0
  );
  insertNotif.run(
    'notif-2',
    userId,
    'safety_tip',
    'Safe Journey Feature Ready',
    'Heading out tonight? Use Safe Journey to auto-track trip progress and alert trusted contacts if delayed.',
    null,
    now,
    0
  );

  // Seed Verified Incidents for Safety Map
  const insertIncident = db.prepare(`
    INSERT INTO incidents (id, user_id, type, description, severity, latitude, longitude, address, status, is_anonymous, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertIncident.run(
    'inc-101',
    userId,
    'Poor Lighting & Unsafe Alley',
    'Streetlamps broken along 4th street alleyway. Very dark after 8 PM.',
    'Medium',
    37.7785,
    -122.4150,
    '4th St & Folsom St',
    'Verified',
    1,
    new Date(Date.now() - 86400000 * 2).toISOString()
  );

  insertIncident.run(
    'inc-102',
    userId,
    'Harassment / Stalking',
    'Group of individuals loitering near south transit gate passing verbal remarks.',
    'High',
    37.7842,
    -122.4068,
    'Transit Hub South Exit',
    'Verified',
    1,
    new Date(Date.now() - 86400000).toISOString()
  );

  insertIncident.run(
    'inc-103',
    userId,
    'Suspicious Activity',
    'Unattended vehicle parked with engine idling near pedestrian underpass.',
    'Low',
    37.7712,
    -122.4280,
    'Market St Underpass',
    'Under Review',
    1,
    new Date(Date.now() - 3600000 * 5).toISOString()
  );
}

export default db;
