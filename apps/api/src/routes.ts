import { Router } from "express";
import { healthRouter } from "./modules/health/health.routes.ts";

/** All API routes. Each feature module exports a router that is mounted here. */
export const routes = Router();

routes.use(healthRouter);
