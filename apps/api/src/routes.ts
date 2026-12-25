import { Router } from "express";
import { authRouter } from "./modules/auth/auth.routes.ts";
import { bannersRouter } from "./modules/banners/banners.routes.ts";
import { categoriesRouter } from "./modules/categories/categories.routes.ts";
import { healthRouter } from "./modules/health/health.routes.ts";
import { mediaRouter } from "./modules/media/media.routes.ts";
import { notificationsRouter } from "./modules/notifications/notifications.routes.ts";
import { ordersAdminRouter } from "./modules/orders/orders.admin.routes.ts";
import { ordersRouter } from "./modules/orders/orders.routes.ts";
import { pincodesRouter } from "./modules/pincodes/pincodes.routes.ts";
import { productsAdminRouter } from "./modules/products/products.admin.routes.ts";
import { productsRouter } from "./modules/products/products.routes.ts";
import { settingsRouter } from "./modules/settings/settings.routes.ts";
import { slotsRouter } from "./modules/slots/slots.routes.ts";
import { trackingRouter } from "./modules/tracking/tracking.routes.ts";
import { usersAdminRouter } from "./modules/users/users.admin.routes.ts";
import { usersRouter } from "./modules/users/users.routes.ts";

/** All API routes. Each feature module exports a router that is mounted here. */
export const routes = Router();

routes.use(healthRouter);
routes.use(mediaRouter);
routes.use(authRouter);
routes.use(usersRouter);
routes.use(pincodesRouter);
routes.use(bannersRouter);
routes.use(categoriesRouter);
routes.use(productsRouter);
routes.use(productsAdminRouter);
routes.use(slotsRouter);
routes.use(settingsRouter);
routes.use(ordersRouter);
routes.use(ordersAdminRouter);
routes.use(trackingRouter);
routes.use(notificationsRouter);
routes.use(usersAdminRouter);
