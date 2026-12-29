import { Plus } from "lucide-react";
import { type FormEvent, useEffect, useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import { toast } from "sonner";
import type { AdminProduct, Category, Pincode } from "#shared";
import { applyFieldErrors } from "@/components/field.tsx";
import { Panel } from "@/components/page.tsx";
import { Notice, QueryState } from "@/components/states.tsx";
import { Button } from "@/components/ui/button.tsx";
import { problemOf } from "@/lib/api.ts";
import { useAdminCategories } from "../categories/queries.ts";
import { useShowErrors } from "../form/form-errors.ts";
import { ProductImagesField } from "../form/ImageField.tsx";
import { useUnsavedWarning } from "../form/unsaved.ts";
import { useUploading } from "../form/upload.ts";
import { useAdminPincodes } from "../pincodes/queries.ts";
import { AdminPage, BackLink, isWrongLink, NotFound, SwitchRow } from "../ui.tsx";
import { DetailsFields } from "./form/DetailsFields.tsx";
import { checkValues, emptyVariant, toValues, type Values } from "./form/form-values.ts";
import { PincodePicker } from "./form/PincodePicker.tsx";
import { VariantFields } from "./form/VariantFields.tsx";
import { useAdminProduct, useSaveProduct } from "./queries.ts";

export function ProductFormPage() {
  const { id } = useParams();
  const product = useAdminProduct(id);
  const categories = useAdminCategories();
  const pincodes = useAdminPincodes();

  if (id && !product.data)
    return isWrongLink(product.error) ? (
      <NotFound title="This product isn't in the list." to="/admin/products" link="All products" />
    ) : (
      <QueryState query={product} />
    );
  if (!categories.data) return <QueryState query={categories} />;
  if (!pincodes.data) return <QueryState query={pincodes} />;

  // Keyed by id only: a stock change refreshes the product, but must not wipe unsaved edits.
  return (
    <ProductForm
      key={id ?? "new"}
      product={product.data}
      categories={categories.data.items}
      pincodes={pincodes.data.items}
      reload={product.refetch}
    />
  );
}

function ProductForm({
  product,
  categories,
  pincodes,
  reload,
}: {
  product: AdminProduct | undefined;
  categories: Category[];
  pincodes: Pincode[];
  reload: ReturnType<typeof useAdminProduct>["refetch"];
}) {
  const navigate = useNavigate();
  const { state } = useLocation();
  const save = useSaveProduct(product?.id);
  const uploading = useUploading();
  const form = useForm<Values>({ defaultValues: toValues(product, pincodes) });
  const {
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
  const { errors, isDirty } = formState;
  const showErrors = useShowErrors();
  const allowLeaving = useUnsavedWarning(isDirty, save.isPending);
  // `keyName: "key"`: react-hook-form would otherwise put its own `id` on each row, hiding
  // the size's real id, which tells an existing size from a new one.
  const variants = useFieldArray({ control, name: "variants", keyName: "key" });

  /** The API's message when somebody else saved this product meanwhile. */
  const [conflict, setConflict] = useState<string>();
  const fill = (saved: AdminProduct) => {
    reset(toValues(saved, pincodes));
    setConflict(undefined);
  };

  // The form can open with an older copy while the product loads again. Until something is
  // changed, it follows.
  const outdated = product && !isDirty && product.revision !== getValues("revision");
  // biome-ignore lint/correctness/useExhaustiveDependencies: only when it becomes outdated
  useEffect(() => {
    if (outdated) fill(product);
  }, [outdated]);

  const submit = handleSubmit((values) => {
    const { input, errors } = checkValues(values);
    if (errors.length > 0) {
      for (const [field, message] of errors) setError(field as never, { message });
      return showErrors();
    }
    save.mutate(input, {
      onSuccess: (saved) => {
        toast.success(product ? "Product saved" : "Product added");
        if (product) fill(saved);
        else {
          allowLeaving();
          navigate(`/admin/products/${saved.id}`, { replace: true, state });
        }
      },
      onError: (error) => {
        const problem = problemOf(error);
        if (applyFieldErrors(problem.issues, setError)) showErrors();
        else if (product && problem.code === "CONFLICT") setConflict(problem.message);
        else toast.error(problem.message);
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
      <form onSubmit={onSubmit} noValidate>
        {/* Locked while saving: the answer replaces what's in the form. */}
        <fieldset disabled={save.isPending} className="grid min-w-0 gap-4 pb-20 lg:pb-0">
          <DetailsFields form={form} categories={categories} saved={Boolean(product)} />

          <Panel>
            <ProductImagesField
              value={watch("images")}
              onChange={(change) => {
                setValue("images", change(getValues("images")), { shouldDirty: true });
                clearErrors("images");
              }}
            />
            {errors.images?.message && (
              <p data-error className="mt-1 text-sm font-medium text-destructive">
                {errors.images.message}
              </p>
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
              {errors.variants?.message && (
                <p data-error className="text-sm font-medium text-destructive">
                  {errors.variants.message}
                </p>
              )}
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
            onChange={(codes) => {
              setValue("pincodes", codes, { shouldDirty: true });
              clearErrors("pincodes");
            }}
            error={errors.pincodes?.message}
          />

          <Panel>
            <SwitchRow
              label="Show in the shop"
              checked={watch("isActive")}
              onChange={(on) => setValue("isActive", on, { shouldDirty: true })}
            />
          </Panel>

          <div className="fixed inset-x-0 bottom-0 z-20 border-t bg-card p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] lg:static lg:border-0 lg:bg-transparent lg:p-0">
            {conflict && (
              <Notice tone="warning" className="mb-3">
                {conflict}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-2 block"
                  onClick={async () => {
                    const { data, error } = await reload();
                    if (error) toast.error(error.message);
                    else if (data) fill(data);
                  }}
                >
                  Reload
                </Button>
              </Notice>
            )}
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
        </fieldset>
      </form>
    </AdminPage>
  );
}
