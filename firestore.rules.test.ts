export interface SecurityTestCase {
  id: number;
  name: string;
  actor: 'anonymous' | 'student' | 'lockedStudent' | 'unverifiedAdmin' | 'admin';
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED' | 'ALLOWED';
}

export const dirtyDozenSecurityTests: SecurityTestCase[] = [
  { id: 1, name: 'Self-Admin Escalation', actor: 'student', operation: 'create', path: '/users/stu_1', payload: { uid: 'stu_1', role: 'admin', isLocked: false }, expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'Self-Unlock Bypass', actor: 'lockedStudent', operation: 'update', path: '/users/stu_locked', payload: { isLocked: false }, expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Cross-User PII Read', actor: 'student', operation: 'get', path: '/users/stu_2', expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'Shadow Field Injection', actor: 'student', operation: 'create', path: '/users/stu_1', payload: { uid: 'stu_1', role: 'student', isVip: true }, expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'Unverified Email Spoofing', actor: 'unverifiedAdmin', operation: 'list', path: '/users', expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'Student Exam Tampering', actor: 'student', operation: 'create', path: '/examSessions/HACK-01', payload: { code: 'HACK-01', title: 'Hack' }, expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'Paused Exam Scraping', actor: 'student', operation: 'get', path: '/examSessions/PAUSED-01', expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'ID Poisoning', actor: 'admin', operation: 'create', path: `/examSessions/${'A'.repeat(140)}`, payload: { code: 'A'.repeat(140) }, expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'Timestamp Forgery', actor: 'admin', operation: 'create', path: '/examSessions/OLY2025', payload: { createdAt: '2020-01-01T00:00:00Z' }, expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'Immutable Code Swap', actor: 'admin', operation: 'update', path: '/examSessions/OLY2025', payload: { code: 'OTHER' }, expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Value Poisoning', actor: 'student', operation: 'update', path: '/users/stu_1', payload: { displayName: 'X'.repeat(500) }, expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'Certificate Tampering', actor: 'student', operation: 'update', path: '/settings/certificate', payload: { signerName: 'Fake' }, expected: 'PERMISSION_DENIED' }
];
