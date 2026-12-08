import { Router } from "express";
import { adminRouter } from "./modules/admin/admin.routes.ts";
import { authRouter } from "./modules/auth/auth.routes.ts";
import { catalogAdminRouter } from "./modules/catalog/catalog.admin.routes.ts";
import { catalogRouter } from "./modules/catalog/catalog.routes.ts";
import { healthRouter } from "./modules/health/health.routes.ts";
import { mediaRouter } from "./modules/media/media.routes.ts";
import { ordersAdminRouter } from "./modules/orders/orders.admin.routes.ts";
import { ordersRouter } from "./modules/orders/orders.routes.ts";
import { settingsRouter } from "./modules/settings/settings.routes.ts";
import { usersRouter } from "./modules/users/users.routes.ts";

/** All API routes. Each feature module exports a router that is mounted here. */
export const routes = Router();

routes.use(healthRouter);
routes.use(mediaRouter);
routes.use(authRouter);
routes.use(usersRouter);
routes.use(catalogRouter);
routes.use(settingsRouter);
routes.use(ordersRouter);
routes.use(catalogAdminRouter);
routes.use(ordersAdminRouter);
routes.use(adminRouter);
