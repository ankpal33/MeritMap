import type { Server } from 'node:http';
import { createApp } from './app.js';
import { EnvValidationError, loadEnv, type AppConfig } from './config/env.js';
import { createLogger, type Logger } from './config/logger.js';

const SHUTDOWN_TIMEOUT_MS = 10_000;

/** Closes the HTTP server, letting in-flight requests finish. Resolves once fully closed. */
function closeServer(server: Server): Promise<void> {
  return new Promise((resolve, reject) => {
    server.close((error) => {
      if (error) {
        reject(error);
      } else {
        resolve();
      }
    });
    // Stop keep-alive connections from holding the process open after in-flight work is done.
    server.closeIdleConnections();
  });
}

function registerShutdownHandlers(server: Server, logger: Logger): void {
  let shuttingDown = false;

  const shutdown = (signal: NodeJS.Signals): void => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info({ signal }, 'shutdown signal received, closing HTTP server');

    const forceExit = setTimeout(() => {
      logger.error({ timeoutMs: SHUTDOWN_TIMEOUT_MS }, 'graceful shutdown timed out, forcing exit');
      process.exit(1);
    }, SHUTDOWN_TIMEOUT_MS);
    forceExit.unref();

    closeServer(server).then(
      () => {
        logger.info('HTTP server closed');
        process.exit(0);
      },
      (error: unknown) => {
        logger.error({ err: error }, 'error while closing HTTP server');
        process.exit(1);
      },
    );
  };

  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

function start(): void {
  let config: AppConfig;
  try {
    config = loadEnv();
  } catch (error) {
    // The logger needs a valid config, so report startup configuration failures directly.
    // EnvValidationError lists variable names and rules only, never their values.
    const message =
      error instanceof EnvValidationError ? error.message : 'Failed to load configuration.';
    process.stderr.write(`${message}\n`);
    process.exit(1);
  }

  const logger = createLogger(config);
  const app = createApp({ config, logger });

  const server = app.listen(config.port, config.host);

  server.once('listening', () => {
    logger.info(
      {
        environment: config.nodeEnv,
        host: config.host,
        port: config.port,
        allowedOriginCount: config.frontendOrigins.length,
      },
      'meritmap-api listening',
    );
  });

  server.once('error', (error: NodeJS.ErrnoException) => {
    logger.fatal({ code: error.code }, 'HTTP server failed to start');
    process.exit(1);
  });

  registerShutdownHandlers(server, logger);
}

start();
