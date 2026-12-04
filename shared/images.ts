import { z } from "zod";

export const UploadKind = z.enum(["product", "category"]).meta({ id: "UploadKind" });
export type UploadKind = z.infer<typeof UploadKind>;

export const UploadResult = z.object({ id: z.string(), url: z.url() }).meta({ id: "UploadResult" });
export type UploadResult = z.infer<typeof UploadResult>;
