import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type {
  AdminProduct,
  AdminProductPage,
  Banner,
  BannerInput,
  BannerList,
  Category,
  CategoryInput,
  CategoryList,
  CreatePincodeBody,
  Pincode,
  PincodeList,
  ProductInput,
  Slot,
  SlotInput,
  SlotList,
  StockAdjustBody,
  StockResult,
  UpdatePincodeBody,
  UploadKind,
  UploadResult,
} from "#shared";
import { adminApi } from "@/lib/api.ts";
import { adminKeys, useRefresh } from "../queries.ts";

export function useAdminProducts(filter: { q?: string; categoryId?: string }) {
  return useInfiniteQuery({
    queryKey: adminKeys.products(filter),
    queryFn: ({ pageParam }) =>
      adminApi.get<AdminProductPage>("/admin/products", { ...filter, page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.hasMore ? last.page + 1 : undefined),
    placeholderData: keepPreviousData,
  });
}

export const useAdminProduct = (id: string | undefined) =>
  useQuery({
    queryKey: adminKeys.product(id ?? ""),
    queryFn: () => adminApi.get<AdminProduct>(`/admin/products/${id}`),
    enabled: Boolean(id),
  });

export function useSaveProduct(id: string | undefined) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: ProductInput) =>
      id
        ? adminApi.put<AdminProduct>(`/admin/products/${id}`, input)
        : adminApi.post<AdminProduct>("/admin/products", input),
    meta: { quiet: true },
    onSuccess: (product) => {
      client.setQueryData(adminKeys.product(product.id), product);
      void client.invalidateQueries({ queryKey: ["admin", "products"] });
    },
  });
}

export function useAdjustStock(productId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ variantId, ...body }: StockAdjustBody & { variantId: string }) =>
      adminApi.post<StockResult>(`/admin/products/${productId}/variants/${variantId}/stock`, body),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: adminKeys.product(productId) });
      void client.invalidateQueries({ queryKey: ["admin", "products"] });
    },
  });
}

export function useUpload() {
  return useMutation({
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

export function useSaveCategory() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: ({ id, input }: { id?: string | undefined; input: CategoryInput }) =>
      id
        ? adminApi.put<Category>(`/admin/categories/${id}`, input)
        : adminApi.post<Category>("/admin/categories", input),
    meta: { quiet: true },
    onSuccess: () => refresh(adminKeys.categories),
  });
}

export const useAdminPincodes = () =>
  useQuery({
    queryKey: adminKeys.pincodes,
    queryFn: () => adminApi.get<PincodeList>("/admin/pincodes"),
  });

export function useCreatePincode() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (body: CreatePincodeBody) => adminApi.post<Pincode>("/admin/pincodes", body),
    meta: { quiet: true },
    onSuccess: () => refresh(adminKeys.pincodes, ["admin", "products"]),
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

export const useAdminBanners = () =>
  useQuery({
    queryKey: adminKeys.banners,
    queryFn: () => adminApi.get<BannerList>("/admin/banners"),
  });

export function useSaveBanner() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: ({ id, input }: { id?: string | undefined; input: BannerInput }) =>
      id
        ? adminApi.put<Banner>(`/admin/banners/${id}`, input)
        : adminApi.post<Banner>("/admin/banners", input),
    meta: { quiet: true },
    onSuccess: () => refresh(adminKeys.banners),
  });
}

export const useAdminSlots = () =>
  useQuery({ queryKey: adminKeys.slots, queryFn: () => adminApi.get<SlotList>("/admin/slots") });

export function useSaveSlot() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: ({ id, input }: { id?: string | undefined; input: SlotInput }) =>
      id
        ? adminApi.put<Slot>(`/admin/slots/${id}`, input)
        : adminApi.post<Slot>("/admin/slots", input),
    meta: { quiet: true },
    onSuccess: () => refresh(adminKeys.slots),
  });
}
