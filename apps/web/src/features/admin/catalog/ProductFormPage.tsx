import { Plus } from "lucide-react";
import type { FormEvent } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { Link, useNavigate, useParams } from "react-router";
import { toast } from "sonner";
import type { AdminProduct, Category, Pincode } from "#shared";
import { ProductInput } from "#shared";
import { applyFieldErrors, Field } from "@/components/field.tsx";
import { Panel } from "@/components/page.tsx";
import { Notice, QueryState } from "@/components/states.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { problemOf } from "@/lib/api.ts";
import { AdminPage, BackLink, parseRupees, SwitchRow } from "../ui.tsx";
import { ProductImagesField } from "./ImageField.tsx";
import { emptyVariant, toValues, type Values } from "./product-form/form-values.ts";
import { PincodePicker } from "./product-form/PincodePicker.tsx";
import { VariantFields } from "./product-form/VariantFields.tsx";
import {
  useAdminCategories,
  useAdminPincodes,
  useAdminProduct,
  useSaveProduct,
  useUploading,
} from "./queries.ts";

export function ProductFormPage() {
  const { id } = useParams();
  const product = useAdminProduct(id);
  const categories = useAdminCategories();
  const pincodes = useAdminPincodes();

  if (id && !product.data) return <QueryState query={product} />;
  if (!categories.data) return <QueryState query={categories} />;
  if (!pincodes.data) return <QueryState query={pincodes} />;

  // Keyed by id only: a stock change refreshes the product, but must not wipe unsaved edits.
  return (
    <ProductForm
      key={id ?? "new"}
      product={product.data}
      categories={categories.data.items}
      pincodes={pincodes.data.items}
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
  const uploading = useUploading();
  const form = useForm<Values>({ defaultValues: toValues(product, pincodes) });
  const {
    register,
    control,
    handleSubmit,
    setError,
    clearErrors,
    watch,
    setValue,
    getValues,
    reset,
    formState,
  } = form;
  const { errors } = formState;
  // `keyName: "key"`: react-hook-form would otherwise put its own `id` on each row, hiding
  // the size's real id, which tells an existing size from a new one.
  const variants = useFieldArray({ control, name: "variants", keyName: "key" });

  const submit = handleSubmit((values) => {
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
        const message = path === "categoryId" ? "Choose a category" : issue.message;
        setError((path === "imageIds" ? "images" : path) as never, { message });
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

  const onSubmit = (event: FormEvent) => {
    // First: react-hook-form doesn't submit while an earlier error is left, and only clears those
    // of plain inputs by itself, not of the photos or pincodes.
    clearErrors();
    void submit(event);
  };

  return (
    <AdminPage
      title={product ? product.name : "Add product"}
      actions={<BackLink to="/admin/products">Products</BackLink>}
    >
      {categories.length === 0 && (
        <Notice tone="warning">
          Add a category first.{" "}
          <Link to="/admin/categories" className="font-semibold underline">
            Categories
          </Link>
        </Notice>
      )}
      <form onSubmit={onSubmit} className="grid gap-4 pb-20 lg:pb-0" noValidate>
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
            value={watch("images")}
            onChange={(change) =>
              setValue("images", change(getValues("images")), { shouldDirty: true })
            }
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

        <PincodePicker
          pincodes={pincodes}
          value={watch("pincodes")}
          onChange={(codes) => setValue("pincodes", codes, { shouldDirty: true })}
          error={errors.pincodes?.message}
        />

        <Panel>
          <SwitchRow
            label="Show in the shop"
            hint="Off hides the product without deleting it."
            checked={watch("isActive")}
            onChange={(on) => setValue("isActive", on, { shouldDirty: true })}
          />
        </Panel>

        <div className="fixed inset-x-0 bottom-0 z-20 border-t bg-card p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] lg:static lg:border-0 lg:bg-transparent lg:p-0">
          <Button
            type="submit"
            size="lg"
            className="w-full lg:w-auto"
            disabled={save.isPending || uploading}
          >
            {save.isPending
              ? "Saving…"
              : uploading
                ? "Uploading…"
                : product
                  ? "Save changes"
                  : "Add product"}
          </Button>
        </div>
      </form>
    </AdminPage>
  );
}
