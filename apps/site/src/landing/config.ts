// The Noventra landing page (T-184): where its buttons go, and whether the 3D hero loads.

export interface Links {
  signIn: string;
  signUp: string;
  contact: string;
}

/** Placeholder until the real address exists; set PUBLIC_CONTACT_EMAIL at build time. */
export const DEFAULT_CONTACT_EMAIL = 'hello@noventra.example';

export function links(appOrigin: string | undefined, contactEmail: string | undefined): Links {
  const app = (appOrigin?.trim() || 'http://localhost:5173').replace(/\/+$/, '');
  const email = contactEmail?.trim() || DEFAULT_CONTACT_EMAIL;
  const subject = encodeURIComponent('Noventra for our hotel');
  return {
    signIn: `${app}/`,
    signUp: `${app}/sign-up`,
    contact: `mailto:${email}?subject=${subject}`,
  };
}

export interface Device {
  reducedMotion: boolean;
  saveData: boolean;
  /** navigator.connection.effectiveType where the browser has it. */
  connection: string | undefined;
  webgl: boolean;
}

/**
 * The 3D hero is about 170 KB zipped, so it loads only where it costs the visitor little and
 * they want motion. Everyone else keeps the drawn still of the hotel already on the page.
 */
export function wants3d(device: Device): boolean {
  if (!device.webgl || device.reducedMotion || device.saveData) return false;
  return !['slow-2g', '2g'].includes(device.connection ?? '');
}
