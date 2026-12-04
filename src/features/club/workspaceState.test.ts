import { canManageClub, changeWorkspace, INITIAL_WORKSPACE, scopeWorkspace } from './workspaceState';

test('workspace state uses an existing account rather than a separate club identity', () => {
  const choice = { userId: null, mode: 'club', clubId: null } as const;
  expect(scopeWorkspace(choice, 'operator')).toEqual({ userId: 'operator', mode: 'club', clubId: null });
  expect(scopeWorkspace(INITIAL_WORKSPACE, 'player').mode).toBe('user');
});

test('workspace selection survives within one account but never leaks across sign-out or account changes', () => {
  const selected = { userId: 'first', mode: 'club', clubId: 'first-club' } as const;
  expect(scopeWorkspace(selected, 'first')).toBe(selected);
  expect(scopeWorkspace(selected, null)).toEqual(INITIAL_WORKSPACE);
  expect(scopeWorkspace(selected, 'second')).toEqual({ userId: 'second', mode: 'user', clubId: null });
});

test('Club mode does not grant management to ordinary or pending members', () => {
  expect(canManageClub({ role: 'owner', status: 'approved' })).toBe(true);
  expect(canManageClub({ role: 'admin', status: 'approved' })).toBe(true);
  expect(canManageClub({ role: 'member', status: 'approved' })).toBe(false);
  expect(canManageClub({ role: 'owner', status: 'pending' })).toBe(false);
  expect(canManageClub({ role: 'admin', status: 'removed' })).toBe(false);
  expect(canManageClub({ role: null, status: null })).toBe(false);
});

test('returning to Personal lands on the Club screen and deleted selections can be cleared', () => {
  const managed = { userId: 'user', mode: 'club', clubId: 'club' } as const;
  expect(changeWorkspace(managed, 'user', 'user')).toMatchObject({ personalTab: 'Club', clubId: 'club' });
  expect(changeWorkspace(managed, 'user', 'club', null).clubId).toBeNull();
  expect(scopeWorkspace({ ...managed, personalTab: 'Club' }, 'different-user')).toEqual({ userId: 'different-user', mode: 'user', clubId: null });
});
