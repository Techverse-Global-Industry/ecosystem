"use client";
import { useT } from "../../i18n/client.ts";
import { useActionState, useState } from "react";
import { Check, X } from "lucide-react";
import { Button, Textarea } from "@techverse/ui";
import { decideAction, type DecisionState } from "../../server/actions/ledger.ts";

export function DecisionForm({
  transactionId,
  ownSubmission = false,
}: {
  transactionId: string;
  /** Two-person rule (D-056): the admin who recorded it can't decide on it. */
  ownSubmission?: boolean;
}) {
  const m = useT().decision;
  const [state, action, pending] = useActionState<DecisionState, FormData>(decideAction, null);
  const [rejecting, setRejecting] = useState(false);
  if (state?.done)
    return (
      <p role="status" className="text-sm font-medium text-success">
        {state.done === "VERIFIED" ? m.verified : m.rejected}
      </p>
    );
  if (ownSubmission) return <p className="text-sm text-text-muted">{m.own}</p>;
  return (
    <form action={action} className="flex flex-col gap-2">
      <input type="hidden" name="transactionId" value={transactionId} />
      {state?.error && (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      )}
      {rejecting ? (
        <>
          <label htmlFor={`r-${transactionId}`} className="text-xs font-medium text-text-muted">
            {m.reason}
          </label>
          <Textarea
            id={`r-${transactionId}`}
            name="reason"
            required
            minLength={5}
            className="min-h-20"
          />
          <div className="flex gap-2">
            <Button size="sm" variant="secondary" type="button" onClick={() => setRejecting(false)}>
              {m.back}
            </Button>
            <Button
              size="sm"
              variant="danger"
              type="submit"
              name="decision"
              value="reject"
              loading={pending}
              icon={<X className="size-4" />}
            >
              {m.reject}
            </Button>
          </div>
        </>
      ) : (
        <div className="flex gap-2">
          <Button size="sm" variant="secondary" type="button" onClick={() => setRejecting(true)}>
            {m.rejectStart}
          </Button>
          <Button
            size="sm"
            type="submit"
            name="decision"
            value="verify"
            loading={pending}
            icon={<Check className="size-4" />}
          >
            {m.verify}
          </Button>
        </div>
      )}
    </form>
  );
}
