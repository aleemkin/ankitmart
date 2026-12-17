import { ArrowLeft, Plus } from "lucide-react";
import { useFieldArray, useForm } from "react-hook-form";
import { Link, useNavigate, useParams } from "react-router";
import { toast } from "sonner";
import type { AdminProduct, Category, Pincode } from "#shared";
import { ProductInput } from "#shared";
import { applyFieldErrors, Field } from "@/components/field.tsx";
import { LoadError, Notice, PageSpinner } from "@/components/states.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Checkbox } from "@/components/ui/checkbox.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Label } from "@/components/ui/label.tsx";
import { Switch } from "@/components/ui/switch.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { problemOf } from "@/lib/api.ts";
import { AdminPage, Panel, parseRupees } from "../ui.tsx";
import { ProductImagesField } from "./ImageField.tsx";
import { emptyVariant, toValues, type Values } from "./product-form/form-values.ts";
import { VariantFields } from "./product-form/VariantFields.tsx";
import {
  useAdminCategories,
  useAdminPincodes,
  useAdminProduct,
  useSaveProduct,
} from "./queries.ts";

export function ProductFormPage() {
  const { id } = useParams();
  const product = useAdminProduct(id);
  const categories = useAdminCategories();
  const pincodes = useAdminPincodes();

  if ((id && product.isPending) || categories.isPending || pincodes.isPending)
    return <PageSpinner />;
  const failed = [product, categories, pincodes].find((q) => q.isError);
  if (failed?.error)
    return <LoadError error={failed.error} onRetry={() => void failed.refetch()} />;

  // Keyed by id only: a stock change refreshes the product, but must not wipe unsaved edits.
  return (
    <ProductForm
      key={id ?? "new"}
      product={product.data}
      categories={categories.data?.items ?? []}
      pincodes={pincodes.data?.items ?? []}
    />
  );
}

function ProductForm({
  product,
  categories,
  pincodes,
}: {
  product: AdminProduct | undefined;
  categories: Category[];
  pincodes: Pincode[];
}) {
  const navigate = useNavigate();
  const save = useSaveProduct(product?.id);
  const form = useForm<Values>({ defaultValues: toValues(product, pincodes) });
  const {
    register,
    control,
    handleSubmit,
    setError,
    clearErrors,
    watch,
    setValue,
    reset,
    formState,
  } = form;
  const { errors } = formState;
  // `keyName: "key"`: react-hook-form would otherwise put its own `id` on each row, hiding
  // the size's real id, which tells an existing size from a new one.
  const variants = useFieldArray({ control, name: "variants", keyName: "key" });
  const chosenPincodes = watch("pincodes");
  const images = watch("images");

  const onSubmit = handleSubmit((values) => {
    clearErrors();
    let bad = false;
    const fail = (name: `variants.${number}.${"mrp" | "price" | "stock"}`, message: string) => {
      setError(name, { message });
      bad = true;
    };
    const rows = values.variants.map((row, i) => {
      const mrp = parseRupees(row.mrp);
      const price = parseRupees(row.price);
      const stock = Number(row.stock || "0");
      if (mrp === null) fail(`variants.${i}.mrp`, "Enter the MRP in ₹");
      if (price === null) fail(`variants.${i}.price`, "Enter the price in ₹");
      if (!row.id && (!Number.isInteger(stock) || stock < 0))
        fail(`variants.${i}.stock`, "Enter a whole number");
      return {
        ...(row.id && { id: row.id }),
        label: row.label,
        mrp: mrp ?? 0,
        price: price ?? 0,
        isActive: row.isActive,
        ...(!row.id && { stock }),
      };
    });
    if (bad) return;

    const input = {
      name: values.name,
      ...(values.slug.trim() && { slug: values.slug.trim() }),
      description: values.description,
      categoryId: values.categoryId,
      imageIds: values.images.map((i) => i.id),
      pincodes: values.pincodes,
      isActive: values.isActive,
      variants: rows,
    };
    const parsed = ProductInput.safeParse(input);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const path = issue.path.join(".") || "name";
        setError((path === "imageIds" ? "images" : path) as never, { message: issue.message });
      }
      return;
    }
    save.mutate(input, {
      onSuccess: (saved) => {
        toast.success(product ? "Product saved" : "Product added");
        if (product) reset(toValues(saved, pincodes));
        else navigate(`/admin/products/${saved.id}`, { replace: true });
      },
      onError: (error) => {
        const problem = problemOf(error);
        if (!applyFieldErrors(problem.issues, setError)) toast.error(problem.message);
      },
    });
  });

  return (
    <AdminPage
      title={product ? product.name : "Add product"}
      actions={
        <Button variant="ghost" size="sm" asChild>
          <Link to="/admin/products">
            <ArrowLeft className="size-4" aria-hidden />
            Products
          </Link>
        </Button>
      }
    >
      {categories.length === 0 && (
        <Notice tone="warning">
          Add a category first.{" "}
          <Link to="/admin/categories" className="font-semibold underline">
            Categories
          </Link>
        </Notice>
      )}
      <form onSubmit={(e) => void onSubmit(e)} className="grid gap-4 pb-20 lg:pb-0" noValidate>
        <Panel title="Details">
          <div className="grid gap-4">
            <Field label="Name" error={errors.name?.message}>
              <Input maxLength={100} {...register("name")} />
            </Field>
            <Field label="Category" error={errors.categoryId?.message}>
              <select
                className="h-11 rounded-lg border border-input bg-card px-3 focus-ring"
                {...register("categoryId")}
              >
                <option value="">Choose a category</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Description" optional error={errors.description?.message}>
              <Textarea rows={3} maxLength={2000} {...register("description")} />
            </Field>
            {product && (
              <Field
                label="Link name"
                hint={`ankitmart.in/p/${watch("slug") || "…"}. Changing it breaks old links.`}
                error={errors.slug?.message}
              >
                <Input autoCapitalize="none" {...register("slug")} />
              </Field>
            )}
          </div>
        </Panel>

        <Panel>
          <ProductImagesField
            value={images}
            onChange={(next) => setValue("images", next, { shouldDirty: true })}
          />
          {errors.images?.message && (
            <p className="mt-1 text-sm font-medium text-destructive">{errors.images.message}</p>
          )}
        </Panel>

        <Panel title="Sizes and prices">
          <div className="grid gap-3">
            {variants.fields.map((field, index) => (
              <VariantFields
                key={field.key}
                form={form}
                index={index}
                variant={product?.variants.find((v) => v.id === field.id)}
                productId={product?.id ?? ""}
                {...(!field.id &&
                  variants.fields.length > 1 && { onRemove: () => variants.remove(index) })}
              />
            ))}
            <p className="text-sm text-muted-foreground">
              Sizes are never deleted, so past orders stay correct. Switch a size off to stop
              selling it.
            </p>
            <Button
              type="button"
              variant="outline"
              className="justify-self-start"
              onClick={() => variants.append({ ...emptyVariant })}
            >
              <Plus className="size-4" aria-hidden />
              Add a size
            </Button>
          </div>
        </Panel>

        <Panel
          title="Where it's sold"
          actions={
            <div className="flex gap-1">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() =>
                  setValue(
                    "pincodes",
                    pincodes.map((p) => p.code),
                    { shouldDirty: true },
                  )
                }
              >
                All
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setValue("pincodes", [], { shouldDirty: true })}
              >
                None
              </Button>
            </div>
          }
        >
          {pincodes.length === 0 ? (
            <Notice tone="warning">
              Add the pincodes you deliver to first.{" "}
              <Link to="/admin/pincodes" className="font-semibold underline">
                Pincodes
              </Link>
            </Notice>
          ) : (
            <div className="grid gap-1 sm:grid-cols-2">
              {pincodes.map((p) => {
                const checked = chosenPincodes.includes(p.code);
                return (
                  <div key={p.code} className="flex min-h-11 items-center gap-3">
                    <Checkbox
                      id={`pin-${p.code}`}
                      checked={checked}
                      onCheckedChange={(on) =>
                        setValue(
                          "pincodes",
                          on
                            ? [...chosenPincodes, p.code]
                            : chosenPincodes.filter((c) => c !== p.code),
                          { shouldDirty: true },
                        )
                      }
                    />
                    <Label htmlFor={`pin-${p.code}`} className="text-base font-normal">
                      <span className="tabular font-semibold">{p.code}</span> {p.area}
                      {!p.isActive && (
                        <span className="text-muted-foreground"> (switched off)</span>
                      )}
                    </Label>
                  </div>
                );
              })}
            </div>
          )}
          {errors.pincodes?.message && (
            <p className="mt-1 text-sm font-medium text-destructive">{errors.pincodes.message}</p>
          )}
        </Panel>

        <Panel>
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="product-active" className="grid gap-0.5">
              <span className="text-base font-semibold">Show in the shop</span>
              <span className="text-sm font-normal text-muted-foreground">
                Off hides the product without deleting it.
              </span>
            </Label>
            <Switch
              id="product-active"
              checked={watch("isActive")}
              onCheckedChange={(on) => setValue("isActive", on, { shouldDirty: true })}
            />
          </div>
        </Panel>

        <div className="fixed inset-x-0 bottom-0 z-20 border-t bg-card p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] lg:static lg:border-0 lg:bg-transparent lg:p-0">
          <Button type="submit" size="lg" className="w-full lg:w-auto" disabled={save.isPending}>
            {save.isPending ? "Saving…" : product ? "Save changes" : "Add product"}
          </Button>
        </div>
      </form>
    </AdminPage>
  );
}
