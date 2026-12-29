import type { UseFormReturn } from "react-hook-form";
import type { Category } from "#shared";
import { Field } from "@/components/field.tsx";
import { Panel } from "@/components/page.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import type { Values } from "./form-values.ts";

/** What the product is: its name, category and description, and once it's saved its link. */
export function DetailsFields({
  form,
  categories,
  saved,
}: {
  form: UseFormReturn<Values>;
  categories: Category[];
  saved: boolean;
}) {
  const { register, watch, formState } = form;
  const { errors } = formState;
  const hidden = categories.some((c) => c.id === watch("categoryId") && !c.isActive);
  return (
    <Panel title="Details">
      <div className="grid gap-4">
        <Field label="Name" error={errors.name?.message}>
          <Input maxLength={100} {...register("name")} />
        </Field>
        <Field
          label="Category"
          error={errors.categoryId?.message}
          {...(hidden && { hint: "This category is hidden, so its products aren't sold." })}
        >
          <select
            className="h-11 rounded-lg border border-input bg-card px-3 focus-ring aria-invalid:border-destructive"
            {...register("categoryId")}
          >
            <option value="">Choose a category</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
                {!c.isActive && " (hidden)"}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Description" optional error={errors.description?.message}>
          <Textarea rows={3} maxLength={2000} {...register("description")} />
        </Field>
        {saved && (
          <Field
            label="Link name"
            hint={`${location.host}/p/${watch("slug") || "…"}. Changing it breaks old links.`}
            error={errors.slug?.message}
          >
            <Input autoCapitalize="none" {...register("slug")} />
          </Field>
        )}
      </div>
    </Panel>
  );
}
