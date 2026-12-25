import { useIsMutating, useMutation } from "@tanstack/react-query";
import type { UploadKind, UploadResult } from "#shared";
import { adminApi } from "@/lib/api.ts";

const UPLOAD = ["admin", "upload"];

/** Whether a picture is still uploading. Saving now would leave it out. */
export const useUploading = () => useIsMutating({ mutationKey: UPLOAD }) > 0;

export function useUpload() {
  return useMutation({
    mutationKey: UPLOAD,
    mutationFn: ({ kind, file }: { kind: UploadKind; file: File }) => {
      const form = new FormData();
      form.set("file", file);
      return adminApi.upload<UploadResult>("/admin/uploads", form, { kind });
    },
  });
}
