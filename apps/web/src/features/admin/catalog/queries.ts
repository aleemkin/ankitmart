import { useIsMutating, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  AdminProduct,
  AdminProductPage,
  BannerInput,
  BannerList,
  CategoryInput,
  CategoryList,
  CreatePincodeBody,
  Pincode,
  PincodeList,
  ProductInput,
  SlotInput,
  SlotList,
  StockAdjustBody,
  StockResult,
  UpdatePincodeBody,
  UploadKind,
  UploadResult,
} from "#shared";
import { adminApi } from "@/lib/api.ts";
import { usePagedQuery } from "@/lib/query.ts";
import { adminKeys, useRefresh } from "../queries.ts";

const PRODUCTS = ["admin", "products"];

export const useAdminProducts = (filter: { q?: string; categoryId?: string }) =>
  usePagedQuery(adminKeys.products(filter), (page) =>
    adminApi.get<AdminProductPage>("/admin/products", { ...filter, page }),
  );

export const useAdminProduct = (id: string | undefined) =>
  useQuery({
    queryKey: adminKeys.product(id ?? ""),
    queryFn: () => adminApi.get<AdminProduct>(`/admin/products/${id}`),
    enabled: Boolean(id),
  });

/** Adds an item, or saves the one with this id. */
const saveTo = <T>(path: string, id: string | undefined, input: unknown) =>
  id ? adminApi.put<T>(`${path}/${id}`, input) : adminApi.post<T>(path, input);

export function useSaveProduct(id: string | undefined) {
  const client = useQueryClient();
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (input: ProductInput) => saveTo<AdminProduct>("/admin/products", id, input),
    meta: { quiet: true },
    onSuccess: (product) => {
      client.setQueryData(adminKeys.product(product.id), product);
      void refresh(PRODUCTS);
    },
  });
}

export function useAdjustStock(productId: string) {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: ({ variantId, ...body }: StockAdjustBody & { variantId: string }) =>
      adminApi.post<StockResult>(`/admin/products/${productId}/variants/${variantId}/stock`, body),
    onSuccess: () => void refresh(adminKeys.product(productId), PRODUCTS),
  });
}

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

export const useAdminCategories = () =>
  useQuery({
    queryKey: adminKeys.categories,
    queryFn: () => adminApi.get<CategoryList>("/admin/categories"),
  });

export const useAdminBanners = () =>
  useQuery({
    queryKey: adminKeys.banners,
    queryFn: () => adminApi.get<BannerList>("/admin/banners"),
  });

export const useAdminSlots = () =>
  useQuery({
    queryKey: adminKeys.slots,
    queryFn: () => adminApi.get<SlotList>("/admin/slots"),
  });

/** `quiet` is for forms, which show the error themselves. */
function useSaveItem<Input>(path: string, key: readonly string[], quiet: boolean) {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: ({ id, input }: { id: string | undefined; input: Input }) =>
      saveTo(path, id, input),
    meta: { quiet },
    onSuccess: () => refresh(key),
  });
}
export const useSaveCategory = () =>
  useSaveItem<CategoryInput>("/admin/categories", adminKeys.categories, true);
export const useSaveBanner = () =>
  useSaveItem<BannerInput>("/admin/banners", adminKeys.banners, true);
export const useSaveSlot = ({ quiet = false } = {}) =>
  useSaveItem<SlotInput>("/admin/slots", adminKeys.slots, quiet);

export const useAdminPincodes = () =>
  useQuery({
    queryKey: adminKeys.pincodes,
    queryFn: () => adminApi.get<PincodeList>("/admin/pincodes"),
  });

export function useCreatePincode() {
  const client = useQueryClient();
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (body: CreatePincodeBody) => adminApi.post<Pincode>("/admin/pincodes", body),
    meta: { quiet: true },
    onSuccess: () => {
      // It may be in every product now. A product form fills in once, when it opens, so one opened
      // from an old copy would take the pincode out again when saved.
      client.removeQueries({ queryKey: ["admin", "product"] });
      return refresh(adminKeys.pincodes, PRODUCTS);
    },
  });
}

export function useUpdatePincode() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: ({ code, ...body }: UpdatePincodeBody & { code: string }) =>
      adminApi.patch<Pincode>(`/admin/pincodes/${code}`, body),
    onSuccess: () => refresh(adminKeys.pincodes),
  });
}
