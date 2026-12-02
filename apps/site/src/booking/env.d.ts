interface ImportMetaEnv {
  readonly PUBLIC_API_ORIGIN?: string;
  /** The staff app, for the landing page's sign-in and sign-up buttons (T-184). */
  readonly PUBLIC_APP_ORIGIN?: string;
  /** Where the landing page's "Talk to us" emails go (T-184). */
  readonly PUBLIC_CONTACT_EMAIL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
