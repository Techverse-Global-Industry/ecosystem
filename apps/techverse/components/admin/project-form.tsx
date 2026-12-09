"use client";
import { useActionState } from "react";
import { Button, Field, Input, Select, Textarea } from "@techverse/ui";
import { saveProjectAction } from "../../server/actions/admin.ts";
import type { FormState } from "../../server/actions/catalog.ts";

type Opt = { id: string; name: string };
type Project = {
  id: string;
  title: string;
  description: string;
  departmentId: string;
  categoryId: string;
  level: string;
  tags: string[];
  year: number | null;
  version: string | null;
  previewText: string | null;
  price: string;
  status: string;
  supportContact: string | null;
};
const LEVELS = [
  ["OND", "OND"],
  ["HND", "HND"],
  ["BSC", "BSc"],
  ["MSC", "MSc"],
  ["PHD", "PhD"],
  ["PROFESSIONAL", "Professional"],
  ["OTHER", "Other"],
];

export function ProjectForm({
  project,
  departments,
  categories,
}: {
  project: Project | null;
  departments: Opt[];
  categories: Opt[];
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveProjectAction, null);
  const fe = state?.fieldErrors ?? {};
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      {project && <input type="hidden" name="id" value={project.id} />}
      {state?.error && (
        <p
          role="alert"
          className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger sm:col-span-2"
        >
          {state.error}
        </p>
      )}
      <Field label="Title" required error={fe.title} className="sm:col-span-2">
        {({ id, invalid }) => (
          <Input id={id} name="title" defaultValue={project?.title} aria-invalid={invalid} />
        )}
      </Field>
      <Field
        label="Description"
        required
        error={fe.description}
        className="sm:col-span-2"
        hint="Describe it as a learning resource."
      >
        {({ id, invalid }) => (
          <Textarea
            id={id}
            name="description"
            defaultValue={project?.description}
            aria-invalid={invalid}
            rows={6}
          />
        )}
      </Field>
      <Field label="Department" error={fe.departmentId}>
        {({ id }) => (
          <Select id={id} name="departmentId" defaultValue={project?.departmentId}>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Field label="Category" error={fe.categoryId}>
        {({ id }) => (
          <Select id={id} name="categoryId" defaultValue={project?.categoryId}>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Field label="Level">
        {({ id }) => (
          <Select id={id} name="level" defaultValue={project?.level ?? "BSC"}>
            {LEVELS.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Field label="Price (FCFA)" required error={fe.price}>
        {({ id, invalid }) => (
          <Input
            id={id}
            name="price"
            inputMode="numeric"
            defaultValue={project?.price}
            aria-invalid={invalid}
          />
        )}
      </Field>
      <Field label="Tags" hint="Comma separated, e.g. web, php, mysql" error={fe.tags}>
        {({ id, describedBy }) => (
          <Input
            id={id}
            name="tags"
            defaultValue={project?.tags.join(", ")}
            aria-describedby={describedBy}
          />
        )}
      </Field>
      <Field label="Status">
        {({ id }) => (
          <Select id={id} name="status" defaultValue={project?.status ?? "DRAFT"}>
            <option value="DRAFT">Draft (hidden)</option>
            <option value="AVAILABLE">Available</option>
            <option value="UNAVAILABLE">Unavailable</option>
            <option value="ARCHIVED">Archived</option>
          </Select>
        )}
      </Field>
      <Field label="Year" error={fe.year}>
        {({ id }) => (
          <Input id={id} name="year" inputMode="numeric" defaultValue={project?.year ?? ""} />
        )}
      </Field>
      <Field label="Version">
        {({ id }) => <Input id={id} name="version" defaultValue={project?.version ?? ""} />}
      </Field>
      <Field label="Preview text" className="sm:col-span-2">
        {({ id }) => (
          <Textarea id={id} name="previewText" defaultValue={project?.previewText ?? ""} rows={3} />
        )}
      </Field>
      <Field label="Support contact" className="sm:col-span-2">
        {({ id }) => (
          <Input id={id} name="supportContact" defaultValue={project?.supportContact ?? ""} />
        )}
      </Field>
      <div className="sm:col-span-2">
        <Button type="submit" loading={pending}>
          {project ? "Save changes" : "Create project"}
        </Button>
      </div>
    </form>
  );
}
