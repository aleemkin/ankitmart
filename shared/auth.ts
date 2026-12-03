import { z } from "zod";
import { Id, IsoDateTime, Phone } from "./common.ts";

/**
 * Who is calling. The website gets its refresh token as an httpOnly cookie; the app gets it in
 * the response body and keeps it in secure storage.
 */
export const ClientKind = z.enum(["web", "app"]).meta({ id: "ClientKind" });
export type ClientKind = z.infer<typeof ClientKind>;

export const FirebaseLoginBody = z
  .object({
    /** The ID token from Firebase phone sign-in. */
    idToken: z.string().min(1),
    client: ClientKind,
  })
  .meta({ id: "FirebaseLoginBody" });
export type FirebaseLoginBody = z.infer<typeof FirebaseLoginBody>;

/** For refresh and logout. The app sends its refresh token; the website's comes as a cookie. */
export const SessionBody = z
  .object({
    client: ClientKind,
    refreshToken: z.string().min(1).optional(),
  })
  .meta({ id: "SessionBody" });
export type SessionBody = z.infer<typeof SessionBody>;

export const AccessToken = z
  .object({
    accessToken: z.string(),
    expiresAt: IsoDateTime,
    /** Only for the app. The website gets it as a cookie instead. */
    refreshToken: z.string().optional(),
  })
  .meta({ id: "AccessToken" });
export type AccessToken = z.infer<typeof AccessToken>;

export const Me = z
  .object({
    id: Id,
    phone: Phone,
    createdAt: IsoDateTime,
  })
  .meta({ id: "Me" });
export type Me = z.infer<typeof Me>;

export const UserSession = AccessToken.extend({ user: Me }).meta({ id: "UserSession" });
export type UserSession = z.infer<typeof UserSession>;
