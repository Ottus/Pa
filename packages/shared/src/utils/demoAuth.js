/**
 * @notice Demo Authentication Store (localStorage-backed)
 * @dev Used ONLY when no real Firebase credentials are configured.
 * Provides persistent dummy customer accounts so registration and login
 * behave like production: unique emails, password verification, sessions
 * that survive page reloads. NOT secure — never enable in production.
 */

const USERS_KEY = 'parcelo_demo_users_v1';
const SESSION_KEY = 'parcelo_demo_session_v1';

export const DEMO_ACCOUNTS = Object.freeze({
  ADMIN_EMAIL: 'admin@parcelo.local',
  ADMIN_PASSWORD: 'AdminPass123!',
  CUSTOMER_EMAIL: 'customer@parcelo.local',
  CUSTOMER_PASSWORD: 'CustomerPass123!',
});

const SEED_USERS = [
  {
    uid: 'demo-admin-0001',
    email: DEMO_ACCOUNTS.ADMIN_EMAIL,
    password: DEMO_ACCOUNTS.ADMIN_PASSWORD,
    name: 'Lead Operations Admin',
    phone: '+2348000000001',
    role: 'admin',
  },
  {
    uid: 'demo-customer-0001',
    email: DEMO_ACCOUNTS.CUSTOMER_EMAIL,
    password: DEMO_ACCOUNTS.CUSTOMER_PASSWORD,
    name: 'Demo Customer',
    phone: '+2348012345678',
    role: 'customer',
  },
];

function loadUsers() {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function saveUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

/**
 * @notice Returns all demo users, seeding defaults on first run.
 * @return {Array<Object>}
 */
export function getDemoUsers() {
  let users = loadUsers();
  if (!users) {
    users = SEED_USERS.map((u) => ({ ...u }));
    saveUsers(users);
  }
  return users;
}

function persist(users) {
  saveUsers(users);
}

/**
 * @notice Finds a demo user by email (case-insensitive)
 */
export function findDemoUserByEmail(email) {
  const normalized = String(email || '').trim().toLowerCase();
  return getDemoUsers().find((u) => u.email.toLowerCase() === normalized) || null;
}

/**
 * @notice Demo registration — mirrors registerCustomer: public signups
 * always receive the 'customer' role.
 * @throws {Error} with code 'auth/email-already-in-use' on duplicate email
 */
export function registerDemoUser({ email, password, name, phone }) {
  const users = getDemoUsers();
  const normalized = String(email || '').trim().toLowerCase();

  if (users.some((u) => u.email.toLowerCase() === normalized)) {
    const err = new Error('This email address is already registered.');
    err.code = 'auth/email-already-in-use';
    throw err;
  }

  const user = {
    uid: `demo-user-${Date.now()}`,
    email: normalized,
    password,
    name: name || 'Parcelo Customer',
    phone: phone || '',
    role: 'customer',
  };
  users.push(user);
  persist(users);
  return user;
}

/**
 * @notice Demo login — verifies email + password against the store.
 * @throws {Error} with code 'auth/invalid-credential' on bad credentials
 */
export function verifyDemoLogin(email, password) {
  const user = findDemoUserByEmail(email);
  if (!user || user.password !== password) {
    const err = new Error('Invalid email or password.');
    err.code = 'auth/invalid-credential';
    throw err;
  }
  return user;
}

// ---------- Session persistence ----------

export function saveDemoSession(email) {
  localStorage.setItem(SESSION_KEY, JSON.stringify({ email }));
}

export function loadDemoSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const { email } = JSON.parse(raw);
    return findDemoUserByEmail(email);
  } catch {
    return null;
  }
}

export function clearDemoSession() {
  localStorage.removeItem(SESSION_KEY);
}
