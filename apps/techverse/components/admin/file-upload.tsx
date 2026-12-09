"use client";
import { useActionState } from "react";
import { Upload } from "lucide-react";
import { Button, Field } from "@techverse/ui";
import { uploadProjectFileAction } from "../../server/actions/admin.ts";
import type { FormState } from "../../server/actions/catalog.ts";

export function FileUpload({ projectId }: { projectId: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    uploadProjectFileAction,
    null,
  );
  return (
    <form action={action} className="flex flex-col gap-3 sm:flex-row sm:items-end">
      <input type="hidden" name="projectId" value={projectId} />
      <Field
        label="Add a file"
        hint="PDF, ZIP, PNG or JPG up to 200 MB. Stored privately."
        error={state?.fieldErrors?.file ?? state?.error}
        className="flex-1"
      >
        {({ id, describedBy }) => (
          <input
            id={id}
            name="file"
            type="file"
            accept=".pdf,.zip,.png,.jpg,.jpeg"
            aria-describedby={describedBy}
            className="block w-full text-sm file:mr-3 file:h-11 file:rounded-lg file:border-0 file:bg-surface-2 file:px-4 file:text-text"
          />
        )}
      </Field>
      <Button
        type="submit"
        variant="secondary"
        loading={pending}
        icon={<Upload className="size-4" />}
      >
        Upload
      </Button>
    </form>
  );
}
