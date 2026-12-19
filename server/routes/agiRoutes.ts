import { Router, type Request, type Response } from 'express';
import { requireAdminUser, requireAuthenticatedUser } from '../middleware/auth.ts';
import { executeShivaCommand } from '../services/shivaEngine.ts';
import {
  getAgiArchitectureSnapshot,
  setSafetyStopState,
} from '../services/agiArchitectureService.ts';
import {
  agiGravityCycleSchema,
  agiSafetyStopSchema,
  validateInput,
} from '../validators/schemas.ts';

export function createAgiRouter(): Router {
  const router = Router();

  router.get('/api/agi/architecture', (req: Request, res: Response) => {
    const userKey = req.auth?.authenticated ? req.auth.email || req.auth.userId : undefined;
    res.json(getAgiArchitectureSnapshot(userKey));
  });

  router.post(
    '/api/agi/safety-stop',
    requireAdminUser,
    (req: Request, res: Response, next) => {
      try {
        const payload = validateInput(agiSafetyStopSchema, req.body);
        const safetyCore = setSafetyStopState({
          active: payload.active,
          reason: payload.reason,
          actorEmail: req.auth?.email || req.auth?.userId || 'admin',
        });
        res.json({
          success: true,
          safetyCore,
        });
      } catch (err) {
        next(err);
      }
    }
  );

  router.post(
    '/api/agi/gravity-cycle',
    requireAuthenticatedUser,
    (req: Request, res: Response, next) => {
      try {
        const payload = validateInput(agiGravityCycleSchema, req.body);
        const userKey = req.auth!.email || req.auth!.userId;
        const result = executeShivaCommand(
          userKey,
          {
            command: 'gravity_trial',
            heightMeters: payload.heightMeters,
            planetGravity: payload.planetGravity,
            massKg: payload.massKg,
            airDrag: payload.airDrag,
            predictedTimeSec: payload.predictedTimeSec,
          },
          { isAdmin: req.auth?.role === 'admin' }
        );
        res.json({
          ok: result.ok,
          message: result.message,
          gravityCycle: result.gravityCycle,
          architecture: getAgiArchitectureSnapshot(userKey),
        });
      } catch (err) {
        next(err);
      }
    }
  );

  return router;
}
