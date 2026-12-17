import { Router } from "express";
import {
  AccountDeletionStatus,
  Address,
  AddressInput,
  AddressList,
  FcmTokenBody,
  Me,
  Ok,
  UpdateMeBody,
} from "#shared";
import { ById, defineRoute } from "../../lib/route.ts";
import {
  createAddress,
  deleteAccount,
  deleteAddress,
  deletionStatus,
  getMe,
  listAddresses,
  savePushToken,
  toAddress,
  toMe,
  updateAddress,
  updateName,
} from "./users.service.ts";

export const usersRouter = Router();

defineRoute(usersRouter, {
  method: "get",
  path: "/me",
  summary: "The logged-in customer",
  tags: ["Account"],
  auth: "user",
  response: Me,
  handler: async ({ auth }) => toMe(await getMe(auth.userId)),
});

defineRoute(usersRouter, {
  method: "patch",
  path: "/me",
  summary: "Change the customer's name",
  tags: ["Account"],
  auth: "user",
  body: UpdateMeBody,
  response: Me,
  handler: async ({ auth, body }) => toMe(await updateName(auth.userId, body.name)),
});

defineRoute(usersRouter, {
  method: "post",
  path: "/me/fcm-token",
  summary: "Save this phone's push token (Android app only)",
  tags: ["Account"],
  auth: "user",
  body: FcmTokenBody,
  response: Ok,
  handler: async ({ auth, body }) => {
    await savePushToken(auth.userId, body.token);
    return { ok: true };
  },
});

defineRoute(usersRouter, {
  method: "get",
  path: "/me/deletion",
  summary: "Whether the customer can delete their account now",
  tags: ["Account"],
  auth: "user",
  response: AccountDeletionStatus,
  handler: ({ auth }) => deletionStatus(auth.userId),
});

defineRoute(usersRouter, {
  method: "delete",
  path: "/me",
  summary: "Delete the customer's account",
  tags: ["Account"],
  auth: "user",
  response: Ok,
  handler: async ({ auth }) => {
    await deleteAccount(auth.userId);
    return { ok: true };
  },
});

// ── Addresses ────────────────────────────────────────────────────────────────────────────────

defineRoute(usersRouter, {
  method: "get",
  path: "/addresses",
  summary: "The customer's saved addresses, default first",
  tags: ["Account"],
  auth: "user",
  response: AddressList,
  handler: async ({ auth }) => ({
    items: (await listAddresses(auth.userId)).map(toAddress),
  }),
});

defineRoute(usersRouter, {
  method: "post",
  path: "/addresses",
  summary: "Save a new address",
  tags: ["Account"],
  auth: "user",
  body: AddressInput,
  response: Address,
  status: 201,
  handler: async ({ auth, body }) => toAddress(await createAddress(auth.userId, body)),
});

defineRoute(usersRouter, {
  method: "patch",
  path: "/addresses/:id",
  summary: "Change a saved address",
  tags: ["Account"],
  auth: "user",
  params: ById,
  body: AddressInput.partial(),
  response: Address,
  handler: async ({ auth, params, body }) =>
    toAddress(await updateAddress(auth.userId, params.id, body)),
});

defineRoute(usersRouter, {
  method: "delete",
  path: "/addresses/:id",
  summary: "Delete a saved address",
  tags: ["Account"],
  auth: "user",
  params: ById,
  response: Ok,
  handler: async ({ auth, params }) => {
    await deleteAddress(auth.userId, params.id);
    return { ok: true };
  },
});
