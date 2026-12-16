import { LayoutGrid, Plus, ShoppingBasket } from "lucide-react";
import { type FormEvent, useState } from "react";
import { toast } from "sonner";
import { type Category, CategoryInput } from "#shared";
import { Field } from "@/components/field.tsx";
import { EmptyState, LoadError, Notice, PageSpinner } from "@/components/states.tsx";
import { Badge } from "@/components/ui/badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Label } from "@/components/ui/label.tsx";
import { Switch } from "@/components/ui/switch.tsx";
import { apiErrors, type Errors, issuesOf } from "../form-errors.ts";
import { AdminPage } from "../ui.tsx";
import { SingleImageField, type UploadedImage } from "./ImageField.tsx";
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
      {query.isPending ? (
        <PageSpinner />
      ) : query.isError ? (
        <LoadError error={query.error} onRetry={() => void query.refetch()} />
      ) : items.length === 0 ? (
        <EmptyState icon={LayoutGrid} art="empty-box" title="No categories yet">
          Categories group products, such as Staples or Dairy.
        </EmptyState>
      ) : (
        <ul className="divide-y overflow-hidden rounded-xl border bg-card">
          {items.map((c) => (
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
                    Position {c.sortOrder}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {editing && (
        <CategoryDialog
          category={editing === "new" ? undefined : editing}
          onClose={() => setEditing(null)}
        />
      )}
    </AdminPage>
  );
}

function CategoryDialog({
  category,
  onClose,
}: {
  category: Category | undefined;
  onClose: () => void;
}) {
  const save = useSaveCategory();
  const [name, setName] = useState(category?.name ?? "");
  const [image, setImage] = useState<UploadedImage | null>(category?.image ?? null);
  const [sortOrder, setSortOrder] = useState(String(category?.sortOrder ?? 0));
  const [isActive, setIsActive] = useState(category?.isActive ?? true);
  const [errors, setErrors] = useState<Errors>({});

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const parsed = CategoryInput.safeParse({
      name,
      imageId: image?.id ?? null,
      sortOrder: Number(sortOrder) || 0,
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
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{category ? "Edit category" : "Add category"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4" noValidate>
          {errors.form && <Notice tone="error">{errors.form}</Notice>}
          <Field label="Name" error={errors.name}>
            <Input
              maxLength={40}
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoFocus
            />
          </Field>
          <div className="w-32">
            <SingleImageField
              kind="category"
              label="Picture"
              value={image}
              onChange={setImage}
              error={errors.imageId}
            />
          </div>
          <Field label="Position" hint="Lower numbers come first." error={errors.sortOrder}>
            <Input
              inputMode="numeric"
              className="w-24"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value.replace(/[^\d-]/g, ""))}
            />
          </Field>
          <div className="flex items-center gap-3">
            <Switch id="category-active" checked={isActive} onCheckedChange={setIsActive} />
            <Label htmlFor="category-active">Show in the shop</Label>
          </div>
          <Button type="submit" size="lg" disabled={save.isPending}>
            {save.isPending ? "Saving…" : "Save"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
