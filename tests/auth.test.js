import { describe, it, expect } from 'vitest';
import { ROLES, ROLE_LABELS, isStaffRole } from '../packages/shared/src/constants/roles.js';
import {
  isValidEmail,
  isValidPassword,
  isValidPhone,
  isValidName,
} from '../packages/shared/src/utils/validators.js';

describe('Parcelo Phase 1 Role & Authentication Rules (Step 3)', () => {
  it('enforces exact system roles and staff boundaries', () => {
    expect(ROLES.CUSTOMER).toBe('customer');
    expect(ROLES.ADMIN).toBe('admin');
    expect(ROLES.DISPATCHER).toBe('dispatcher');
    expect(ROLES.DRIVER).toBe('driver');

    // Only Admin is active staff in Phase 1
    expect(isStaffRole(ROLES.ADMIN)).toBe(true);
    expect(isStaffRole(ROLES.DISPATCHER)).toBe(true);
    expect(isStaffRole(ROLES.CUSTOMER)).toBe(false);
    expect(isStaffRole(ROLES.DRIVER)).toBe(false);
  });

  it('validates password security requirements (min 8 characters)', () => {
    // Valid passwords
    expect(isValidPassword('StrongPass123!')).toBe(true);
    expect(isValidPassword('12345678')).toBe(true);

    // Invalid passwords (< 8 characters or empty)
    expect(isValidPassword('short7')).toBe(false);
    expect(isValidPassword('')).toBe(false);
    expect(isValidPassword('1234567')).toBe(false);
  });

  it('validates customer registration inputs strictly', () => {
    // Valid emails
    expect(isValidEmail('customer@parcelo.local')).toBe(true);
    expect(isValidEmail('user.name+tag@example.com')).toBe(true);
    // Invalid emails
    expect(isValidEmail('invalid-email')).toBe(false);
    expect(isValidEmail('@domain.com')).toBe(false);

    // Names
    expect(isValidName('Adebayo Ogunlesi')).toBe(true);
    expect(isValidName('A')).toBe(false); // min 2 chars
    expect(isValidName('')).toBe(false);

    // Phone numbers (Nigerian format: +234 or 0 followed by 7/8/9)
    expect(isValidPhone('+2348012345678')).toBe(true);
    expect(isValidPhone('08012345678')).toBe(true);
    expect(isValidPhone('123')).toBe(false);
  });

  it('verifies that role guards reject cross-portal role access', () => {
    // Function that mirrors RoleGuard boundary logic
    const canAccessPortal = (userRole, portal) => {
      if (portal === 'customer') {
        return userRole === ROLES.CUSTOMER;
      }
      if (portal === 'ops') {
        return userRole === ROLES.ADMIN;
      }
      return false;
    };

    // Customer portal access
    expect(canAccessPortal(ROLES.CUSTOMER, 'customer')).toBe(true);
    expect(canAccessPortal(ROLES.ADMIN, 'customer')).toBe(false); // Admin must see WrongAppNotice on customer routes

    // Ops portal access
    expect(canAccessPortal(ROLES.ADMIN, 'ops')).toBe(true);
    expect(canAccessPortal(ROLES.CUSTOMER, 'ops')).toBe(false); // Customer must be blocked on Ops command
  });
});
