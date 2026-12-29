// Creates the shop's admin account, or changes its username and password.
//   ADMIN_USERNAME=ankit ADMIN_PASSWORD='your own password' pnpm admin:set
// Changing the password logs the admin out of every device.
import argon2 from "argon2";
import { z } from "zod";
import { isProduction } from "../config.ts";
import { connectDb, disconnectDb } from "../lib/db.ts";
import { Admin } from "../modules/auth/admin.model.ts";
import { Session } from "../modules/auth/session.model.ts";
import { AdminLocation } from "../modules/tracking/location.model.ts";

/** The passwords printed in the guides, which anyone can read. */
const EXAMPLES = ["a long password", "your own password"];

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
if (isProduction && EXAMPLES.includes(password)) {
  console.error("That is the example from the guide. Choose your own password.");
  process.exit(1);
}

await connectDb();
try {
  const passwordHash = await argon2.hash(password);
  // There is only ever one admin: update it if it exists.
  const existing = await Admin.findOne().lean();
  if (existing) {
    // A lost phone must get no more messages. Phones that log in again register themselves again.
    await Admin.updateOne(
      { _id: existing._id },
      { $set: { username, passwordHash, fcmTokens: [] } },
    );
    const { deletedCount } = await Session.deleteMany({
      ownerId: existing._id,
      ownerType: "admin",
    });
    // The phone that was sharing its position is logged out too.
    await AdminLocation.updateMany({}, { $set: { isSharing: false } });
    console.log(`Admin updated: ${username}. Logged out of ${deletedCount} device(s).`);
  } else {
    await Admin.create({ username, passwordHash });
    console.log(`Admin created: ${username}`);
  }
} finally {
  await disconnectDb();
}
