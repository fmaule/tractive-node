import { AppConfig } from '../config';
import { AuthService } from '../modules/auth/auth.service';
import { AuthStore } from '../modules/auth/auth.store';

declare module 'fastify' {
  interface FastifyInstance {
    config: AppConfig;
    authStore: AuthStore;
    authService: AuthService;
  }
}
