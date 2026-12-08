import { Router } from "express";
import { z } from "zod";
import {
  AccountDeletionStatus,
  Address,
  AddressInput,
  AddressList,
  FcmTokenBody,
  Id,
  Me,
  Ok,
  UpdateMeBody,
} from "#shared";
import { objectId } from "../../lib/mongo.ts";
import { defineRoute } from "../../lib/route.ts";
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

const AddressParams = z.object({ id: Id });

defineRoute(usersRouter, {
  method: "get",
  path: "/me",
  summary: "The logged-in customer",
  tags: ["Account"],
  auth: "user",
  response: Me,
  handler: async ({ auth }) => toMe(await getMe(objectId(auth.userId))),
});

defineRoute(usersRouter, {
  method: "patch",
  path: "/me",
  summary: "Change the customer's name",
  tags: ["Account"],
  auth: "user",
  body: UpdateMeBody,
  response: Me,
  handler: async ({ auth, body }) => toMe(await updateName(objectId(auth.userId), body.name)),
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
    await savePushToken(objectId(auth.userId), body.token);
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
  handler: ({ auth }) => deletionStatus(objectId(auth.userId)),
});

defineRoute(usersRouter, {
  method: "delete",
  path: "/me",
  summary: "Delete the customer's account",
  tags: ["Account"],
  auth: "user",
  response: Ok,
  handler: async ({ auth }) => {
    await deleteAccount(objectId(auth.userId));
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
    items: (await listAddresses(objectId(auth.userId))).map(toAddress),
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
  handler: async ({ auth, body }) => toAddress(await createAddress(objectId(auth.userId), body)),
});

defineRoute(usersRouter, {
  method: "patch",
  path: "/addresses/:id",
  summary: "Change a saved address",
  tags: ["Account"],
  auth: "user",
  params: AddressParams,
  body: AddressInput.partial(),
  response: Address,
  handler: async ({ auth, params, body }) =>
    toAddress(await updateAddress(objectId(auth.userId), objectId(params.id, "Address"), body)),
});

defineRoute(usersRouter, {
  method: "delete",
  path: "/addresses/:id",
  summary: "Delete a saved address",
  tags: ["Account"],
  auth: "user",
  params: AddressParams,
  response: Ok,
  handler: async ({ auth, params }) => {
    await deleteAddress(objectId(auth.userId), objectId(params.id, "Address"));
    return { ok: true };
  },
});
