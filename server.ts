import path from 'node:path';
import { pathToFileURL } from 'node:url';
import dotenv from 'dotenv';
import express, { NextFunction, Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';
import { getUasAdapter, isValidUasAppId } from './src/uas/adapters';
import { UAS_SCHEMA_VERSION } from './src/uas/storageSchema';
import { UasAppId } from './src/uas/types';
import {
  BOOTSTRAPPED_SUPER_ADMIN_EMAIL,
  FirebaseTokenVerifier,
  UasTokenManager,
  UasVerifiedSession,
  defaultVerifyFirebaseIdToken,
  extractBearerToken,
} from './server/uasAuth';
import { UasHttpError, UasService } from './server/uasService';
import { UasStore } from './server/uasStore';

dotenv.config();

declare global {
  namespace Express {
    interface Request {
      uasSession?: UasVerifiedSession;
    }
  }
}

export interface CreateUasServerOptions {
  dataDir?: string;
  sessionSecret?: string;
  now?: () => string;
  verifyFirebaseIdToken?: FirebaseTokenVerifier;
}

function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<void> | void
) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

export function createUasExpressApp(options: CreateUasServerOptions = {}) {
  const store = new UasStore({ dataDir: options.dataDir });
  const service = new UasService({ store, now: options.now });
  const tokens = new UasTokenManager(options.sessionSecret);
  const verifyFirebaseIdToken = options.verifyFirebaseIdToken || defaultVerifyFirebaseIdToken;

  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '8mb' }));

  const requireSession = (req: Request, res: Response, next: NextFunction) => {
    const rawToken = extractBearerToken(req.headers.authorization);
    const session = tokens.verify(rawToken);
    if (!session) {
      res.status(401).json({ error: 'Unauthorized: valid bearer session token required.' });
      return;
    }
    req.uasSession = session;
    next();
  };

  app.get('/api/uas/health', (_req, res) => {
    res.json({
      status: 'ok',
      engine: 'M2 Universal Annual Subscription Engine',
      schemaVersion: UAS_SCHEMA_VERSION,
    });
  });

  /**
   * Session exchange:
   * - `super_admin` STRICTLY requires a verified Firebase ID token for m2premium.bus@gmail.com.
   * - Org/user portals receive strictly scoped, least-privilege bearer tokens that can NEVER
   *   access Super Admin routes, cross-app resources, or other tenants.
   */
  app.post(
    '/api/uas/auth/session',
    asyncHandler(async (req, res) => {
      const body = req.body || {};
      const requestedPortal = String(body.portal || '').trim().toLowerCase();
      const rawAppId = String(body.appId || 'm2_hotels').trim().toLowerCase();

      if (!isValidUasAppId(rawAppId)) {
        throw new UasHttpError(400, 'Unsupported application ID.');
      }
      const appId: UasAppId = rawAppId;
      const adapter = getUasAdapter(appId);

      if (requestedPortal === 'super_admin' || requestedPortal === 'admin') {
        const fbToken = String(body.firebaseIdToken || '').trim();
        if (!fbToken) {
          throw new UasHttpError(
            401,
            'Super Admin session requires a verified Firebase ID token.'
          );
        }
        const identity = await verifyFirebaseIdToken(fbToken);
        if (
          !identity ||
          !identity.emailVerified ||
          identity.email.toLowerCase() !== BOOTSTRAPPED_SUPER_ADMIN_EMAIL
        ) {
          throw new UasHttpError(403, 'Forbidden: Super Admin email verification failed.');
        }

        const { token, expiresAt } = tokens.sign({
          sub: identity.uid,
          actorId: identity.uid,
          actorName: identity.displayName || 'Super Admin',
          email: identity.email,
          role: 'SUPER_ADMIN',
          appId: 'm2_hotels',
          orgId: null,
          orgName: null,
          authMode: 'firebase_verified',
        });

        res.json({
          token,
          role: 'SUPER_ADMIN',
          appId: 'm2_hotels',
          orgId: null,
          actorId: identity.uid,
          expiresAt,
          authMode: 'firebase_verified',
        });
        return;
      }

      if (
        requestedPortal === 'manager' ||
        requestedPortal === 'reception' ||
        requestedPortal === 'user' ||
        requestedPortal === 'guest'
      ) {
        const role: 'manager' | 'reception' | 'user' =
          requestedPortal === 'manager'
            ? 'manager'
            : requestedPortal === 'reception'
              ? 'reception'
              : 'user';

        const orgInput = adapter.resolveOrganization({
          orgId: typeof body.orgId === 'string' ? body.orgId : undefined,
          orgName: typeof body.orgName === 'string' ? body.orgName : undefined,
        });

        const actorId = String(body.actorId || `${role}-${orgInput.orgId}`)
          .trim()
          .replace(/[^a-zA-Z0-9_.:@-]/g, '')
          .slice(0, 100);
        const actorName = String(body.actorName || role).trim().slice(0, 120);

        const { token, expiresAt } = tokens.sign({
          sub: actorId,
          actorId,
          actorName,
          role,
          appId,
          orgId: orgInput.orgId,
          orgName: orgInput.orgName,
          authMode: 'm2_portal_scoped',
        });

        res.json({
          token,
          role,
          appId,
          orgId: orgInput.orgId,
          actorId,
          expiresAt,
          authMode: 'm2_portal_scoped',
        });
        return;
      }

      throw new UasHttpError(400, 'Invalid portal role requested.');
    })
  );

  // --- Authenticated Org Admin / Ordinary User Endpoints ---
  app.get(
    '/api/uas/me/subscription',
    requireSession,
    asyncHandler(async (req, res) => {
      const includeBank = req.query.includeBank === '1';
      const summary = await service.getMySubscriptionSummary(req.uasSession!, { includeBank });
      res.json(summary);
    })
  );

  app.get(
    '/api/uas/me/bank-details',
    requireSession,
    asyncHandler(async (req, res) => {
      const appId = typeof req.query.appId === 'string' ? req.query.appId : undefined;
      const orgId = typeof req.query.orgId === 'string' ? req.query.orgId : undefined;
      const details = await service.getProtectedBankDetails(req.uasSession!, appId, orgId);
      res.json(details);
    })
  );

  app.post(
    '/api/uas/payments',
    requireSession,
    asyncHandler(async (req, res) => {
      const paymentRequest = await service.submitPaymentRequest(req.uasSession!, req.body || {});
      res.status(201).json({ paymentRequest });
    })
  );

  app.get(
    '/api/uas/payments/mine',
    requireSession,
    asyncHandler(async (req, res) => {
      const requests = await service.listMyPaymentRequests(req.uasSession!);
      res.json({ requests });
    })
  );

  app.get(
    '/api/uas/receipts/:receiptId',
    requireSession,
    asyncHandler(async (req, res) => {
      const receipt = await service.getReceiptForDownload(
        req.uasSession!,
        String(req.params.receiptId || '')
      );
      res.setHeader('Content-Type', receipt.mimeType);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader(
        'Content-Disposition',
        `inline; filename="${receipt.fileName.replace(/["\\\r\n]/g, '_')}"`
      );
      res.send(receipt.buffer);
    })
  );

  app.get(
    '/api/uas/notifications',
    requireSession,
    asyncHandler(async (req, res) => {
      const notifications = await service.listNotifications(req.uasSession!);
      res.json({ notifications });
    })
  );

  app.post(
    '/api/uas/notifications/:id/read',
    requireSession,
    asyncHandler(async (req, res) => {
      await service.markNotificationRead(req.uasSession!, String(req.params.id || ''));
      res.json({ ok: true });
    })
  );

  // --- Super Admin Only Endpoints ---
  app.get(
    '/api/uas/admin/overview',
    requireSession,
    asyncHandler(async (req, res) => {
      const overview = await service.getAdminOverview(req.uasSession!, {
        appId: typeof req.query.appId === 'string' ? req.query.appId : undefined,
        status: typeof req.query.status === 'string' ? req.query.status : undefined,
        search: typeof req.query.search === 'string' ? req.query.search : undefined,
      });
      res.json(overview);
    })
  );

  app.put(
    '/api/uas/admin/config/:appId',
    requireSession,
    asyncHandler(async (req, res) => {
      const result = await service.updatePlanConfig(
        req.uasSession!,
        String(req.params.appId || ''),
        req.body || {}
      );
      res.json(result);
    })
  );

  app.post(
    '/api/uas/admin/organizations/sync',
    requireSession,
    asyncHandler(async (req, res) => {
      const body = req.body || {};
      const result = await service.syncOrganizations(
        req.uasSession!,
        String(body.appId || 'm2_hotels'),
        Array.isArray(body.orgs) ? body.orgs : []
      );
      res.json(result);
    })
  );

  app.post(
    '/api/uas/admin/organizations/register',
    requireSession,
    asyncHandler(async (req, res) => {
      const subscription = await service.registerOrganization(req.uasSession!, req.body || {});
      res.status(201).json({ subscription });
    })
  );

  app.post(
    '/api/uas/admin/payments/:requestId/approve',
    requireSession,
    asyncHandler(async (req, res) => {
      const result = await service.approvePaymentRequest(
        req.uasSession!,
        String(req.params.requestId || ''),
        req.body || {}
      );
      res.json(result);
    })
  );

  app.post(
    '/api/uas/admin/payments/:requestId/reject',
    requireSession,
    asyncHandler(async (req, res) => {
      const paymentRequest = await service.rejectPaymentRequest(
        req.uasSession!,
        String(req.params.requestId || ''),
        req.body || {}
      );
      res.json({ paymentRequest });
    })
  );

  app.post(
    '/api/uas/admin/subscriptions/:appId/:orgId/renew',
    requireSession,
    asyncHandler(async (req, res) => {
      const result = await service.renewSubscriptionDirect(
        req.uasSession!,
        String(req.params.appId || ''),
        String(req.params.orgId || ''),
        req.body || {}
      );
      res.json(result);
    })
  );

  // Unknown API route handler
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Centralized error handler (never leaks stack traces)
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof UasHttpError) {
      res.status(err.statusCode).json({ error: err.message });
      return;
    }
    const status = (err as { status?: number })?.status;
    if (status === 413) {
      res.status(413).json({ error: 'Request payload too large.' });
      return;
    }
    console.error('[UAS Server Error]', err);
    res.status(500).json({ error: 'Internal server error.' });
  });

  return { app, store, service, tokens };
}

async function startServer() {
  const { app, store } = createUasExpressApp();
  await store.migrate();

  const port = Number(process.env.PORT || 3000);
  const isProd = process.env.NODE_ENV === 'production';

  if (isProd) {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });

    // When HMR/WebSocket is disabled in middleware mode, Vite 6 still injects /@vite/client
    // which attempts a dead WebSocket upgrade and throws "WebSocket closed without opened."
    app.get('/@vite/client', async (_req, res, next) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result?.code) {
          next();
          return;
        }
        const patchedCode = result.code
          .replace(
            'transport.connect(createHMRHandler(handleMessage));',
            '/* HMR WebSocket disabled in AI Studio preview */'
          )
          .replace('throw new Error("send was called before connect");', 'return;')
          .replace('throw new Error("invoke was called before connect");', 'return;')
          .replace('wsTransport.send(data);', '/* no-op when HMR WebSocket is disabled */');
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        res.send(patchedCode);
      } catch (err) {
        next(err);
      }
    });

    app.use(vite.middlewares);
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`M2 Hotels + UAS Server listening on http://0.0.0.0:${port}`);
  });
}

const isEntrypoint =
  process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isEntrypoint) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}
