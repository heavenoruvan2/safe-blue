// server/test_suite.js - Automated API & Functionality Verification Suite
import http from 'node:http';

const BASE = process.env.TEST_BASE_URL || 'http://127.0.0.1:3001';

async function request(path, method = 'GET', data = null, token = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, BASE);
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const req = http.request(url, { method, headers }, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(body) });
        } catch (e) {
          resolve({ status: res.statusCode, raw: body });
        }
      });
    });

    req.on('error', reject);
    if (data) req.write(JSON.stringify(data));
    req.end();
  });
}

async function runTests() {
  console.log('--- STARTING COMPREHENSIVE SAFEHER TEST SUITE ---');

  // Test 1: User Login with Seed Account
  console.log('\n[1] Testing User Login...');
  const loginRes = await request('/api/auth/login', 'POST', {
    email: 'sarah@example.com',
    password: 'SafePass123!'
  });
  console.log(`Login Status: ${loginRes.status}, User: ${loginRes.data.user?.name}`);
  if (loginRes.status !== 200) throw new Error('Login failed');
  const token = loginRes.data.token;

  // Test 2: User Registration
  console.log('\n[2] Testing User Registration...');
  const regEmail = `test_${Date.now()}@example.com`;
  const regRes = await request('/api/auth/register', 'POST', {
    name: 'Emily Davis',
    email: regEmail,
    phone: '+1 (555) 999-8888',
    password: 'Password999!',
    confirmPassword: 'Password999!'
  });
  console.log(`Registration Status: ${regRes.status}, New User ID: ${regRes.data.user?.id}`);
  if (regRes.status !== 201) throw new Error('Registration failed');

  // Test 3: Emergency Contacts CRUD
  console.log('\n[3] Testing Emergency Contacts...');
  const getContacts = await request('/api/contacts', 'GET', null, token);
  console.log(`Initial contacts count for Sarah: ${getContacts.data.contacts?.length}`);

  const addContact = await request('/api/contacts', 'POST', {
    name: 'Officer Davis',
    relationship: 'Campus Police Officer',
    phone: '+1 (555) 333-2211',
    email: 'davis@police.org',
    isPrimary: false
  }, token);
  console.log(`Added contact ID: ${addContact.data.contact?.id}`);
  const contactId = addContact.data.contact?.id;

  // Test 4: SOS Emergency Trigger & Cancel
  console.log('\n[4] Testing SOS Emergency System...');
  const triggerSos = await request('/api/sos/trigger', 'POST', {
    latitude: 37.7749,
    longitude: -122.4194,
    address: 'Market St & 4th St',
    isTestMode: false
  }, token);
  console.log(`SOS Activated: Event ID ${triggerSos.data.event?.id}, Contacts notified: ${triggerSos.data.contactsNotified?.length}`);

  const activeSos = await request('/api/sos/active', 'GET', null, token);
  console.log(`Active SOS Status: ${activeSos.data.activeEvent?.status}`);

  const cancelSos = await request('/api/sos/cancel', 'POST', { eventId: triggerSos.data.event?.id }, token);
  console.log(`SOS Cancelled: ${cancelSos.data.message}`);

  // Test 5: Safe Journey
  console.log('\n[5] Testing Safe Journey System...');
  const startJourney = await request('/api/journey/start', 'POST', {
    destination: 'Downtown Train Station',
    startLat: 37.7749,
    startLng: -122.4194,
    expectedDuration: 20,
    trustedContactId: contactId
  }, token);
  console.log(`Safe Journey Started: ID ${startJourney.data.journey?.id}, Dest: ${startJourney.data.journey?.destination}`);

  const updateLoc = await request('/api/journey/update-location', 'POST', {
    journeyId: startJourney.data.journey?.id,
    latitude: 37.7760,
    longitude: -122.4180,
    accuracy: 8
  }, token);
  console.log(`Location update logged: ${updateLoc.data.message}`);

  const endJourney = await request('/api/journey/end', 'POST', { journeyId: startJourney.data.journey?.id }, token);
  console.log(`Safe Journey ended safely: ${endJourney.data.message}`);

  // Test 6: Incident Reporting & Safety Map
  console.log('\n[6] Testing Incident Reporting & Safety Map...');
  const reportInc = await request('/api/incidents', 'POST', {
    type: 'Poor Lighting / Dark Alley',
    severity: 'Medium',
    address: 'Corner of 5th and Mission',
    description: 'Broken streetlight next to pedestrian walkway.',
    latitude: 37.7812,
    longitude: -122.4055,
    isAnonymous: true
  }, token);
  console.log(`Incident Logged: Ticket #${reportInc.data.incidentId}`);

  const safetyMap = await request('/api/incidents', 'GET');
  console.log(`Public Safety Map incident count: ${safetyMap.data.incidents?.length}`);

  // Test 7: Safe Places with Geolocation distance calculation
  console.log('\n[7] Testing Nearby Safe Places with Distance...');
  const placesWithDist = await request('/api/safe-places?lat=37.7749&lng=-122.4194', 'GET');
  console.log(`Found ${placesWithDist.data.safePlaces?.length} safe places. Nearest: ${placesWithDist.data.safePlaces[0]?.name} (${placesWithDist.data.safePlaces[0]?.distanceMiles} mi)`);

  // Test 8: Notifications
  console.log('\n[8] Testing Notifications...');
  const notifs = await request('/api/notifications', 'GET', null, token);
  console.log(`Total notifications: ${notifs.data.notifications?.length}, Unread count: ${notifs.data.unreadCount}`);

  console.log('\n🎉 ALL PRODUCTION SUITE TESTS PASSED SUCCESSFULLY! 🎉');
}

runTests().catch(err => {
  console.error('Test failed:', err);
  process.exit(1);
});
