import { defineConfig } from 'vitest/config';

export default defineConfig({
  define: {
    __SUPABASE_URL__: JSON.stringify('https://example.supabase.co'),
    __SUPABASE_PUBLISHABLE_KEY__: JSON.stringify('test-publishable-key'),
    __API_BASE_URL__: JSON.stringify('http://127.0.0.1:4000/api/v1'),
  },
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.test.{ts,tsx}'],
    clearMocks: true,
    restoreMocks: true,
  },
});
