// This file is needed to support autocomplete for process.env
export {};

declare global {
  namespace NodeJS {
    interface ProcessEnv {
      // Optional app base url
      NEXT_PUBLIC_APP_BASE_URL?: string;

      // Supabase (public / non-secret)
      NEXT_PUBLIC_SUPABASE_URL: string;
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: string;
      SUPABASE_JWKS_URL?: string;

      // Supabase (server-only secrets)
      SUPABASE_SECRET_KEY?: string;
      DATABASE_URL?: string;
    }
  }
}
