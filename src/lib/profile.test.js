import { describe, expect, it, vi } from 'vitest';
import {
  defaultProfile,
  loadOrCreateProfile,
  persistProfilePatch,
  profileFromRow,
  profileToRow,
} from './profile.js';

const authUser = {
  id: 'user-123',
  email: 'learner@example.com',
  user_metadata: { display_name: 'Learner Bee', language: 'id' },
};

function queryClient({ existing = null } = {}) {
  let payload = null;
  const chain = {
    select: vi.fn(() => chain),
    eq: vi.fn(() => chain),
    maybeSingle: vi.fn(async () => ({ data: existing, error: null })),
    upsert: vi.fn((value) => { payload = value; return chain; }),
    single: vi.fn(async () => ({
      data: {
        id: payload.id,
        display_name: payload.display_name,
        mode: payload.mode,
        language: payload.language,
        app_data: payload.app_data,
      },
      error: null,
    })),
    getPayload: () => payload,
  };
  return { from: vi.fn(() => chain), chain };
}

describe('profile persistence mapping', () => {
  it('maps only approved profile fields to the database row', () => {
    const row = profileToRow({
      ...defaultProfile({ id: authUser.id, name: 'A Student', email: authUser.email }),
      mode: 'student',
      language: 'ja',
      tasks: [{ id: 'task-1' }],
      password: 'must-not-persist',
      passwordHash: 'must-not-persist',
    });

    expect(row).toMatchObject({ id: authUser.id, display_name: 'A Student', mode: 'student', language: 'ja' });
    expect(row.app_data.tasks).toEqual([{ id: 'task-1' }]);
    expect(JSON.stringify(row)).not.toMatch(/passwordHash|must-not-persist/);
    expect(row).not.toHaveProperty('email');
  });

  it('uses the authenticated email and rejects an invalid stored mode', () => {
    const profile = profileFromRow({
      id: authUser.id,
      display_name: 'Cloud Name',
      mode: 'admin',
      language: 'ko',
      app_data: { xp: 42 },
    }, authUser);

    expect(profile).toMatchObject({ id: authUser.id, name: 'Cloud Name', email: authUser.email, mode: null, language: 'ko', xp: 42 });
  });

  it('creates a profile from matching legacy progress without migrating credentials', async () => {
    const client = queryClient();
    const legacy = {
      email: authUser.email,
      name: 'Legacy Name',
      mode: 'student',
      language: 'ms',
      xp: 125,
      tasks: [{ id: 'task-legacy', title: 'Study' }],
      passwordHash: 'old-client-hash',
    };

    const profile = await loadOrCreateProfile(client, authUser, 'id', legacy);

    expect(profile).toMatchObject({ name: 'Learner Bee', mode: 'student', language: 'ms', xp: 125 });
    expect(profile.tasks).toEqual(legacy.tasks);
    expect(client.chain.upsert).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(client.chain.getPayload())).not.toContain('old-client-hash');
  });

  it('imports legacy values only into cloud defaults and preserves existing cloud progress', async () => {
    const defaults = defaultProfile();
    const existing = {
      id: authUser.id,
      display_name: 'Learner Bee',
      mode: null,
      language: 'id',
      app_data: { ...profileToRow(defaults).app_data, xp: 50, tasks: [{ id: 'cloud-task' }] },
    };
    const client = queryClient({ existing });
    const profile = await loadOrCreateProfile(client, authUser, 'id', {
      mode: 'umkm',
      language: 'ja',
      xp: 200,
      tasks: [{ id: 'legacy-task' }],
      favorites: ['Idea A'],
    });

    expect(client.chain.upsert).toHaveBeenCalledTimes(1);
    expect(profile).toMatchObject({ mode: 'umkm', language: 'ja', xp: 50 });
    expect(profile.tasks).toEqual([{ id: 'cloud-task' }]);
    expect(profile.favorites).toEqual(['Idea A']);
  });

  it('sends only whitelisted app data through the atomic profile patch RPC', async () => {
    const client = { rpc: vi.fn(async () => ({ data: true, error: null })) };
    await persistProfilePatch(client, {
      name: 'New Name',
      mode: 'umkm',
      language: 'ar',
      transactions: [{ id: 'tx-1' }],
      passwordHash: 'must-not-persist',
    });

    expect(client.rpc).toHaveBeenCalledWith('patch_my_profile', {
      p_display_name: 'New Name',
      p_mode: 'umkm',
      p_language: 'ar',
      p_app_data_patch: { transactions: [{ id: 'tx-1' }] },
    });
  });
});
