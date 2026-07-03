import type { TypeBoxTypeProvider } from '@fastify/type-provider-typebox';
import Fastify, { type FastifyInstance } from 'fastify';
import type { AppConfig } from './config';
import authPlugin from './modules/auth/auth.plugin';
import authRoutes from './modules/auth/auth.routes';
import eventTimelineRoutes from './modules/event-timeline/event-timeline.routes';
import geofenceRoutes from './modules/geofence/geofence.routes';
import hardwareRoutes from './modules/hardware/hardware.routes';
import locationHistoryRoutes from './modules/location/location-history.routes';
import locationRoutes from './modules/location/location.routes';
import trackerListRoutes from './modules/tracker/tracker-list.routes';
import trackerRoutes from './modules/tracker/tracker.routes';
import corsPlugin from './plugins/cors.plugin';
import errorHandlerPlugin from './plugins/error-handler.plugin';
import swaggerPlugin from './plugins/swagger.plugin';

/**
 * Builds (but does not start listening on) a fully-wired Fastify app.
 * Used by server.ts to boot the real process, and by every route spec via
 * app.inject() so tests exercise the identical construction path.
 *
 * Registration order matters:
 *   error-handler -> cors -> swagger -> auth.plugin -> route modules
 * error-handler must be first so it catches errors from anything registered
 * afterward. swagger must precede route registration to pick up every
 * route's schema. auth.plugin decorates app.authStore/app.authService and
 * must precede any route module that reads them.
 */
export function buildApp(config: AppConfig): FastifyInstance {
  const app = Fastify({
    logger: config.nodeEnv === 'production' ? true : { transport: { target: 'pino-pretty' } },
  }).withTypeProvider<TypeBoxTypeProvider>();

  app.decorate('config', config);

  app.register(errorHandlerPlugin);
  app.register(corsPlugin);
  app.register(swaggerPlugin);

  app.register(authPlugin);
  app.register(authRoutes);
  app.register(locationRoutes);
  app.register(locationHistoryRoutes);
  app.register(hardwareRoutes);
  app.register(trackerRoutes);
  app.register(trackerListRoutes);
  app.register(geofenceRoutes);
  app.register(eventTimelineRoutes);

  return app;
}
