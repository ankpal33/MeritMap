import { describe, expect, it, vi } from 'vitest';
import { EnvValidationError, loadEnv } from '../src/config/env.js';

function expectInvalid(source: Record<string, string>, variable: string): EnvValidationError {
  try {
    loadEnv(source);
  } catch (error) {
    expect(error).toBeInstanceOf(EnvValidationError);
    const validationError = error as EnvValidationError;
    expect(validationError.problems.map((problem) => problem.variable)).toContain(variable);
    return validationError;
  }
  throw new Error(`Expected loadEnv to reject invalid ${variable}`);
}

describe('loadEnv: valid configuration', () => {
  it('accepts a fully specified valid configuration', () => {
    const config = loadEnv({
      NODE_ENV: 'production',
      PORT: '8080',
      HOST: 'localhost',
      FRONTEND_ORIGINS: 'https://app.example.com,http://localhost:3000',
      LOG_LEVEL: 'warn',
      // Required in production (see "loadEnv: Supabase configuration").
      SUPABASE_URL: 'https://abcdefghij.supabase.co',
      SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_AbCdEfGhIjKlMnOpQrStUvWx',
    });

    expect(config).toEqual({
      nodeEnv: 'production',
      port: 8080,
      host: 'localhost',
      frontendOrigins: ['https://app.example.com', 'http://localhost:3000'],
      logLevel: 'warn',
      supabase: {
        url: 'https://abcdefghij.supabase.co',
        publishableKey: 'sb_publishable_AbCdEfGhIjKlMnOpQrStUvWx',
      },
    });
  });

  it('applies the documented defaults when nothing is set', () => {
    expect(loadEnv({})).toEqual({
      nodeEnv: 'development',
      port: 4000,
      host: '127.0.0.1',
      frontendOrigins: ['http://localhost:3000'],
      logLevel: 'info',
      supabase: undefined,
    });
  });

  it('treats blank values as unset', () => {
    const config = loadEnv({
      NODE_ENV: '',
      PORT: '   ',
      HOST: '',
      FRONTEND_ORIGINS: ' ',
      LOG_LEVEL: '',
    });

    expect(config.nodeEnv).toBe('development');
    expect(config.port).toBe(4000);
    expect(config.frontendOrigins).toEqual(['http://localhost:3000']);
  });

  it('defaults only the variables that are missing', () => {
    const config = loadEnv({ PORT: '5001' });

    expect(config.port).toBe(5001);
    expect(config.host).toBe('127.0.0.1');
  });

  it('trims whitespace, ignores empty list items and de-duplicates origins', () => {
    const config = loadEnv({
      FRONTEND_ORIGINS: ' http://localhost:3000 , ,https://a.example.com,http://localhost:3000',
    });

    expect(config.frontendOrigins).toEqual(['http://localhost:3000', 'https://a.example.com']);
  });

  it('accepts the boundary ports 1 and 65535', () => {
    expect(loadEnv({ PORT: '1' }).port).toBe(1);
    expect(loadEnv({ PORT: '65535' }).port).toBe(65535);
  });

  it('accepts IPv4, IPv6 loopback and localhost hosts', () => {
    expect(loadEnv({ HOST: '127.0.0.1' }).host).toBe('127.0.0.1');
    expect(loadEnv({ HOST: '::1' }).host).toBe('::1');
    expect(loadEnv({ HOST: 'localhost' }).host).toBe('localhost');
  });

  it('ignores unrelated and unknown variables', () => {
    const config = loadEnv({ SOMETHING_ELSE: 'x', SUPABASE_SERVICE_ROLE_KEY: 'ignored' });

    expect(config.nodeEnv).toBe('development');
    expect(config).not.toHaveProperty('SOMETHING_ELSE');
  });

  it('returns a frozen configuration object', () => {
    const config = loadEnv({});

    expect(Object.isFrozen(config)).toBe(true);
    expect(Object.isFrozen(config.frontendOrigins)).toBe(true);
  });
});

describe('loadEnv: invalid configuration', () => {
  it.each(['abc', '0', '65536', '-1', '4000.5', '99999', '1e3', '0x1F90', '12345678'])(
    'rejects invalid PORT %j',
    (port) => {
      expectInvalid({ PORT: port }, 'PORT');
    },
  );

  it.each(['staging', 'prod', 'PRODUCTION', 'dev'])(
    'rejects unsupported NODE_ENV %j',
    (nodeEnv) => {
      expectInvalid({ NODE_ENV: nodeEnv }, 'NODE_ENV');
    },
  );

  it.each([
    ['not a url', 'localhost:3000'],
    ['bare word', 'frontend'],
    ['wildcard', '*'],
    ['wildcard subdomain', 'https://*.example.com'],
    ['trailing slash', 'http://localhost:3000/'],
    ['path', 'http://localhost:3000/app'],
    ['query', 'http://localhost:3000?x=1'],
    ['unsupported scheme', 'ftp://example.com'],
    ['javascript scheme', 'javascript:alert(1)'],
    ['credentials', 'https://user:pw@example.com'],
    ['default port', 'https://example.com:443'],
    ['one bad entry in a list', 'http://localhost:3000,not-an-origin'],
  ])('rejects malformed FRONTEND_ORIGINS: %s', (_label, origins) => {
    expectInvalid({ FRONTEND_ORIGINS: origins }, 'FRONTEND_ORIGINS');
  });

  it('rejects too many origins', () => {
    const origins = Array.from(
      { length: 21 },
      (_, index) => `https://a${String(index)}.example.com`,
    );
    expectInvalid({ FRONTEND_ORIGINS: origins.join(',') }, 'FRONTEND_ORIGINS');
  });

  it.each(['0.0.0.0', '::', '0:0:0:0:0:0:0:0', 'bad host!', 'a b'])('rejects HOST %j', (host) => {
    expectInvalid({ HOST: host }, 'HOST');
  });

  it.each(['verbose', 'INFO', 'all'])('rejects unsupported LOG_LEVEL %j', (level) => {
    expectInvalid({ LOG_LEVEL: level }, 'LOG_LEVEL');
  });

  it('reports every invalid variable at once', () => {
    const error = expectInvalid({ PORT: 'x', NODE_ENV: 'nope', LOG_LEVEL: 'nope' }, 'PORT');

    expect(error.problems.map((problem) => problem.variable)).toEqual([
      'NODE_ENV',
      'PORT',
      'LOG_LEVEL',
    ]);
  });

  it('never includes the offending values in the error message or problems', () => {
    const error = expectInvalid(
      {
        PORT: 'SECRET_PORT_VALUE',
        NODE_ENV: 'SECRET_NODE_ENV_VALUE',
        HOST: 'SECRET_HOST_VALUE!',
        FRONTEND_ORIGINS: 'SECRET_ORIGIN_VALUE',
        LOG_LEVEL: 'SECRET_LEVEL_VALUE',
      },
      'PORT',
    );

    const everything = `${error.message}\n${JSON.stringify(error.problems)}\n${String(error.stack)}`;
    expect(everything).not.toContain('SECRET_');
    expect(error.message).toContain('PORT');
    expect(error.message).toContain('.env.example');
  });
});

describe('loadEnv: isolation', () => {
  it('does not read or mutate process.env when a source is supplied', () => {
    vi.stubEnv('PORT', '9999');
    vi.stubEnv('NODE_ENV', 'production');
    const before = { ...process.env };

    const config = loadEnv({ PORT: '4321' });

    expect(config.port).toBe(4321);
    expect(config.nodeEnv).toBe('development');
    expect(process.env).toEqual(before);
  });

  it('reads process.env by default, and unstubbing restores the original environment', () => {
    vi.stubEnv('PORT', '5555');
    expect(loadEnv().port).toBe(5555);

    vi.unstubAllEnvs();

    expect(process.env.PORT).not.toBe('5555');
  });

  it('does not leak state between calls', () => {
    loadEnv({ PORT: '6001' });

    expect(loadEnv({}).port).toBe(4000);
  });
});

const URL_OK = 'https://abcdefghij.supabase.co';
const KEY_OK = 'sb_publishable_AbCdEfGhIjKlMnOpQrStUvWx';
const b64 = (value: object): string => Buffer.from(JSON.stringify(value)).toString('base64url');
const legacyKey = (role: string): string =>
  `${b64({ alg: 'HS256' })}.${b64({ role, iss: 'supabase' })}.sig_nature_value_here`;

describe('loadEnv: Supabase configuration', () => {
  it('is optional outside production and absent when unset', () => {
    expect(loadEnv({ NODE_ENV: 'development' }).supabase).toBeUndefined();
    expect(loadEnv({ NODE_ENV: 'test' }).supabase).toBeUndefined();
  });

  it('accepts a project URL with a publishable key, and freezes the result', () => {
    const config = loadEnv({ SUPABASE_URL: URL_OK, SUPABASE_PUBLISHABLE_KEY: KEY_OK });
    expect(config.supabase).toEqual({ url: URL_OK, publishableKey: KEY_OK });
    expect(Object.isFrozen(config.supabase)).toBe(true);
  });

  it('accepts a legacy anon JWT key', () => {
    expect(
      loadEnv({ SUPABASE_URL: URL_OK, SUPABASE_PUBLISHABLE_KEY: legacyKey('anon') }).supabase,
    ).toBeDefined();
  });

  it('allows http only for localhost outside production (local Supabase)', () => {
    expect(
      loadEnv({ SUPABASE_URL: 'http://127.0.0.1:54321', SUPABASE_PUBLISHABLE_KEY: KEY_OK }).supabase
        ?.url,
    ).toBe('http://127.0.0.1:54321');
    expect(
      loadEnv({ SUPABASE_URL: 'http://localhost:54321', SUPABASE_PUBLISHABLE_KEY: KEY_OK })
        .supabase,
    ).toBeDefined();
  });

  it.each([
    ['plain http to a remote host', 'http://abcdefghij.supabase.co'],
    ['a path', 'https://abcdefghij.supabase.co/rest/v1'],
    ['a trailing slash', 'https://abcdefghij.supabase.co/'],
    ['embedded credentials', 'https://user:pass@abcdefghij.supabase.co'],
    ['a query string', 'https://abcdefghij.supabase.co?x=1'],
    ['not a URL', 'abcdefghij'],
    ['a non-http scheme', 'ftp://abcdefghij.supabase.co'],
  ])('rejects SUPABASE_URL with %s', (_label, url) => {
    expectInvalid({ SUPABASE_URL: url, SUPABASE_PUBLISHABLE_KEY: KEY_OK }, 'SUPABASE_URL');
  });

  it.each([
    ['a secret key', 'sb_secret_AbCdEfGhIjKlMnOpQrStUvWx'],
    ['a service_role JWT', legacyKey('service_role')],
    ['whitespace', 'sb_publishable_ has spaces in it xx'],
    ['too short', 'short'],
  ])('rejects a publishable key that is %s', (_label, key) => {
    expectInvalid(
      { SUPABASE_URL: URL_OK, SUPABASE_PUBLISHABLE_KEY: key },
      'SUPABASE_PUBLISHABLE_KEY',
    );
  });

  it('requires the URL and key together', () => {
    expectInvalid({ SUPABASE_URL: URL_OK }, 'SUPABASE_PUBLISHABLE_KEY');
    expectInvalid({ SUPABASE_PUBLISHABLE_KEY: KEY_OK }, 'SUPABASE_URL');
  });

  it('requires both in production, over https only', () => {
    expectInvalid({ NODE_ENV: 'production' }, 'SUPABASE_URL');
    expectInvalid({ NODE_ENV: 'production' }, 'SUPABASE_PUBLISHABLE_KEY');
    expectInvalid(
      {
        NODE_ENV: 'production',
        SUPABASE_URL: 'http://localhost:54321',
        SUPABASE_PUBLISHABLE_KEY: KEY_OK,
      },
      'SUPABASE_URL',
    );
    expect(
      loadEnv({ NODE_ENV: 'production', SUPABASE_URL: URL_OK, SUPABASE_PUBLISHABLE_KEY: KEY_OK })
        .supabase,
    ).toBeDefined();
  });

  it('treats blank values as unset', () => {
    expect(loadEnv({ SUPABASE_URL: '  ', SUPABASE_PUBLISHABLE_KEY: '' }).supabase).toBeUndefined();
  });

  it('never echoes a rejected key or URL in the error', () => {
    const secret = 'sb_secret_SUPERSECRETVALUE1234567890';
    try {
      loadEnv({
        SUPABASE_URL: 'https://user:hunter2@evil.example',
        SUPABASE_PUBLISHABLE_KEY: secret,
      });
      throw new Error('expected rejection');
    } catch (error) {
      const text = JSON.stringify([
        (error as Error).message,
        (error as EnvValidationError).problems,
      ]);
      expect(text).not.toContain('SUPERSECRETVALUE');
      expect(text).not.toContain('hunter2');
      expect(text).not.toContain('evil.example');
    }
  });

  it('never accepts a service-role variable: it is not part of the configuration', () => {
    const config = loadEnv({
      SUPABASE_URL: URL_OK,
      SUPABASE_PUBLISHABLE_KEY: KEY_OK,
      SUPABASE_SERVICE_ROLE_KEY: 'x'.repeat(40),
    });
    expect(JSON.stringify(config)).not.toContain('xxxxxxxxxx');
    expect(Object.keys(config.supabase ?? {}).sort()).toEqual(['publishableKey', 'url']);
  });
});
