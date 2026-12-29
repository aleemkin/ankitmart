import { LayoutGrid, Plus, ShoppingBasket } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { type Category, CategoryInput } from "#shared";
import { Field } from "@/components/field.tsx";
import { EmptyState, QueryState } from "@/components/states.tsx";
import { Badge } from "@/components/ui/badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { apiErrors, issuesOf, useErrors } from "../form/form-errors.ts";
import { SingleImageField, type UploadedImage } from "../form/ImageField.tsx";
import { PositionField } from "../form/PositionField.tsx";
import { useChanged } from "../form/unsaved.ts";
import { useUploading } from "../form/upload.ts";
import { AdminPage, FormDialog, LIST, SwitchRow } from "../ui.tsx";
import { useAdminCategories, useSaveCategory } from "./queries.ts";

export function CategoriesPage() {
  const query = useAdminCategories();
  const [editing, setEditing] = useState<Category | "new" | null>(null);
  const items = query.data?.items ?? [];

  return (
    <AdminPage
      title="Categories"
      subtitle="Shown on the home page in this order."
      actions={
        <Button onClick={() => setEditing("new")}>
          <Plus className="size-5" aria-hidden />
          Add category
        </Button>
      }
    >
      <QueryState query={query}>
        {items.length === 0 ? (
          <EmptyState icon={LayoutGrid} art="empty-box" title="No categories yet">
            Categories group products, such as Staples or Dairy.
          </EmptyState>
        ) : (
          <ul className={LIST}>
            {items.map((c, index) => (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => setEditing(c)}
                  className="flex w-full items-center gap-3 p-3 text-left hover:bg-accent/50 focus-visible:bg-accent focus-visible:outline-none"
                >
                  {c.image ? (
                    <img
                      src={c.image.url}
                      alt=""
                      className="size-12 rounded-lg border bg-white object-contain"
                    />
                  ) : (
                    <span className="flex size-12 items-center justify-center rounded-lg bg-muted">
                      <ShoppingBasket className="size-5 text-muted-foreground" aria-hidden />
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2 font-semibold">
                      {c.name}
                      {!c.isActive && <Badge variant="secondary">Hidden</Badge>}
                    </span>
                    <span className="block text-sm text-muted-foreground">
                      Position {index + 1}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </QueryState>
      {editing && (
        <CategoryDialog
          category={editing === "new" ? undefined : editing}
          categories={items}
          onClose={() => setEditing(null)}
        />
      )}
    </AdminPage>
  );
}

function CategoryDialog({
  category,
  categories,
  onClose,
}: {
  category: Category | undefined;
  categories: Category[];
  onClose: () => void;
}) {
  const save = useSaveCategory();
  const uploading = useUploading();
  const [name, setName] = useState(category?.name ?? "");
  const [image, setImage] = useState<UploadedImage | null>(category?.image ?? null);
  // A new category goes last.
  const [sortOrder, setSortOrder] = useState(
    category ? categories.indexOf(category) : categories.length,
  );
  const [isActive, setIsActive] = useState(category?.isActive ?? true);
  const { errors, setErrors, clear } = useErrors();
  const dirty = useChanged([name, image?.id, sortOrder, isActive]);

  const submit = () => {
    const parsed = CategoryInput.safeParse({
      name,
      imageId: image?.id ?? null,
      sortOrder,
      isActive,
      ...(category && { slug: category.slug }),
    });
    if (!parsed.success) return setErrors(issuesOf(parsed.error));
    save.mutate(
      { id: category?.id, input: parsed.data },
      {
        onSuccess: () => {
          toast.success(category ? "Category saved" : "Category added");
          onClose();
        },
        onError: (e) => setErrors(apiErrors(e)),
      },
    );
  };

  return (
    <FormDialog
      title={category ? "Edit category" : "Add category"}
      error={errors.form}
      saving={save.isPending}
      uploading={uploading}
      dirty={dirty}
      onSubmit={submit}
      onClose={onClose}
    >
      <Field label="Name" error={errors.name}>
        <Input
          maxLength={40}
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            clear("name");
          }}
          autoFocus
        />
      </Field>
      <div className="w-32">
        <SingleImageField
          kind="category"
          label="Picture"
          value={image}
          onChange={(chosen) => {
            setImage(chosen);
            clear("imageId");
          }}
          error={errors.imageId}
        />
      </div>
      <PositionField
        value={sortOrder}
        count={category ? categories.length : categories.length + 1}
        onChange={setSortOrder}
        error={errors.sortOrder}
      />
      <SwitchRow
        label="Show in the shop"
        hint="Off hides the category and stops selling its products. Orders already placed still need delivering."
        checked={isActive}
        onChange={setIsActive}
      />
    </FormDialog>
  );
}
