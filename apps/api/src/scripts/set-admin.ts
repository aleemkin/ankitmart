// Creates the shop's admin account, or changes its username and password.
//   ADMIN_USERNAME=ankit ADMIN_PASSWORD='a long password' pnpm admin:set
// Changing the password logs the admin out of every device.
import argon2 from "argon2";
import { z } from "zod";
import { connectDb, disconnectDb } from "../lib/db.ts";
import { Admin } from "../modules/auth/admin.model.ts";
import { Session } from "../modules/auth/session.model.ts";

const Input = z.object({
  ADMIN_USERNAME: z.string().trim().min(3, "Use at least 3 characters").max(64),
  ADMIN_PASSWORD: z.string().min(8, "Use at least 8 characters").max(200),
});

const input = Input.safeParse(process.env);
if (!input.success) {
  console.error(`Set ADMIN_USERNAME and ADMIN_PASSWORD:\n${z.prettifyError(input.error)}`);
  process.exit(1);
}
const { ADMIN_USERNAME: username, ADMIN_PASSWORD: password } = input.data;

await connectDb();
try {
  const passwordHash = await argon2.hash(password);
  // There is only ever one admin: update it if it exists.
  const existing = await Admin.findOne().lean();
  if (existing) {
    await Admin.updateOne({ _id: existing._id }, { $set: { username, passwordHash } });
    const { deletedCount } = await Session.deleteMany({
      ownerId: existing._id,
      ownerType: "admin",
    });
    console.log(`Admin updated: ${username}. Logged out of ${deletedCount} device(s).`);
  } else {
    await Admin.create({ username, passwordHash });
    console.log(`Admin created: ${username}`);
  }
} finally {
  await disconnectDb();
}
