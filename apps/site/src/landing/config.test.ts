import { describe, expect, it } from 'vitest';
import { DEFAULT_CONTACT_EMAIL, links, wants3d, type Device } from './config.ts';

// The Noventra landing page (T-184).

describe('landing links', () => {
  it('points sign-in and sign-up at the staff app', () => {
    const l = links('https://app.noventra.example/', 'sales@noventra.example');
    expect(l.signIn).toBe('https://app.noventra.example/');
    expect(l.signUp).toBe('https://app.noventra.example/sign-up');
    expect(l.contact).toBe('mailto:sales@noventra.example?subject=Noventra%20for%20our%20hotel');
  });

  it('falls back to the local staff app and the placeholder email', () => {
    const l = links(undefined, ' ');
    expect(l.signUp).toBe('http://localhost:5173/sign-up');
    expect(l.contact.startsWith(`mailto:${DEFAULT_CONTACT_EMAIL}?`)).toBe(true);
  });
});

describe('when the 3D hero loads', () => {
  const fast: Device = { reducedMotion: false, saveData: false, connection: '4g', webgl: true };

  it('loads on a normal connection', () => {
    expect(wants3d(fast)).toBe(true);
    expect(wants3d({ ...fast, connection: undefined })).toBe(true);
  });

  it.each([
    ['no WebGL', { webgl: false }],
    ['reduced motion', { reducedMotion: true }],
    ['data saver', { saveData: true }],
    ['a 2G connection', { connection: '2g' }],
    ['a slow 2G connection', { connection: 'slow-2g' }],
  ])('keeps the still picture with %s', (_label, change: Partial<Device>) => {
    expect(wants3d({ ...fast, ...change })).toBe(false);
  });
});
