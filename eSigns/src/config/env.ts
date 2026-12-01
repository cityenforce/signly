declare const process: { env: Record<string, string | undefined> };

const DEFAULT_URL = 'https://monumental-antiquewhite-rail-25.hostingersite.com/api';

export const ENV = {
  // Loaded from .env at bundle time via babel.config.js, with production Hostinger fallback
  API_BASE_URL: (process.env.API_BASE_URL || DEFAULT_URL).replace(/\/+$/, ''),
};

export const setApiBaseUrl = (newUrl: string) => {
  ENV.API_BASE_URL = newUrl.replace(/\/+$/, '');
};
