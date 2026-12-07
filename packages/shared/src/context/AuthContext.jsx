import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { auth, isFirebaseConfigured } from '../firebase/firebaseApp.js';
import { ROLES } from '../constants/roles.js';
import {
  registerDemoUser,
  verifyDemoLogin,
  saveDemoSession,
  loadDemoSession,
  clearDemoSession,
  DEMO_ACCOUNTS,
} from '../utils/demoAuth.js';

const AuthContext = createContext(null);

/**
 * @notice Parcelo Global Authentication Provider
 * @dev Manages user session and claims-based roles.
 * Provides fallback demo authentication when live Firebase API keys are pending.
 */
export function AuthProvider({ children, defaultRole = ROLES.CUSTOMER }) {
  const [user, setUser] = useState(null);
  const [role, setRole] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isDemoMode, setIsDemoMode] = useState(!isFirebaseConfigured);

  useEffect(() => {
    // Demo mode: restore persisted session (no auto-login — users sign in
    // with the seeded dummy credentials or a self-registered account).
    if (!isFirebaseConfigured) {
      const sessionUser = loadDemoSession();
      if (sessionUser) {
        setUser({
          uid: sessionUser.uid,
          email: sessionUser.email,
          displayName: sessionUser.name,
          phone: sessionUser.phone,
        });
        setRole(sessionUser.role);
      }
      setLoading(false);
      return;
    }

    // Live Firebase Authentication Listener
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          // Force refresh token to obtain custom claims (role)
          const tokenResult = await firebaseUser.getIdTokenResult(true);
          const claimRole = tokenResult.claims.role || ROLES.CUSTOMER;

          setUser({
            uid: firebaseUser.uid,
            email: firebaseUser.email,
            displayName: firebaseUser.displayName || 'Parcelo User',
            phoneNumber: firebaseUser.phoneNumber,
          });
          setRole(claimRole);
        } catch (err) {
          console.warn('[Parcelo Auth] Failed to read custom claims:', err);
          setUser({
            uid: firebaseUser.uid,
            email: firebaseUser.email,
          });
          setRole(ROLES.CUSTOMER);
        }
      } else {
        setUser(null);
        setRole(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [defaultRole]);

  const toClientUser = (u) => ({
    uid: u.uid,
    email: u.email,
    displayName: u.name || u.displayName || 'Parcelo User',
    phone: u.phone || u.phoneNumber || null,
  });

  // Sign In Action
  const login = async (email, password) => {
    if (!isFirebaseConfigured) {
      const demoUser = verifyDemoLogin(email, password);
      saveDemoSession(demoUser.email);
      const clientUser = toClientUser(demoUser);
      setUser(clientUser);
      setRole(demoUser.role);
      return { user: clientUser, role: demoUser.role };
    }

    const credential = await signInWithEmailAndPassword(auth, email, password);
    const tokenResult = await credential.user.getIdTokenResult();
    const claimRole = tokenResult.claims.role || ROLES.CUSTOMER;
    setRole(claimRole);
    return { user: credential.user, role: claimRole };
  };

  // Register Customer Action
  const register = async (email, password, name, phone) => {
    if (!isFirebaseConfigured) {
      const demoUser = registerDemoUser({ email, password, name, phone });
      saveDemoSession(demoUser.email);
      const clientUser = toClientUser(demoUser);
      setUser(clientUser);
      setRole(ROLES.CUSTOMER);
      return { user: clientUser, role: ROLES.CUSTOMER };
    }

    const credential = await createUserWithEmailAndPassword(auth, email, password);
    if (name) {
      await updateProfile(credential.user, { displayName: name });
    }
    // New public registrations are strictly CUSTOMER
    setRole(ROLES.CUSTOMER);
    return { user: credential.user, role: ROLES.CUSTOMER };
  };

  // Sign Out Action
  const logout = async () => {
    if (isFirebaseConfigured) {
      await signOut(auth);
    } else {
      clearDemoSession();
    }
    setUser(null);
    setRole(null);
  };

  // Demo Role Switcher (development convenience — signs into the seeded
  // demo account for that role, or signs out when null)
  const switchDemoRole = (newRole) => {
    if (!isFirebaseConfigured) {
      if (newRole === null) {
        logout();
        return;
      }
      const email =
        newRole === ROLES.ADMIN ? DEMO_ACCOUNTS.ADMIN_EMAIL : DEMO_ACCOUNTS.CUSTOMER_EMAIL;
      const password =
        newRole === ROLES.ADMIN ? DEMO_ACCOUNTS.ADMIN_PASSWORD : DEMO_ACCOUNTS.CUSTOMER_PASSWORD;
      const demoUser = verifyDemoLogin(email, password);
      saveDemoSession(demoUser.email);
      setUser(toClientUser(demoUser));
      setRole(demoUser.role);
      console.info(`[Parcelo Auth] Switched demo session to: ${demoUser.email}`);
      return;
    }
    console.info(`[Parcelo Auth] switchDemoRole ignored — live Firebase mode`);
  };

  const value = {
    user,
    role,
    loading,
    isDemoMode,
    login,
    register,
    logout,
    switchDemoRole,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/**
 * @notice Hook to consume Parcelo Authentication Context
 */
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
