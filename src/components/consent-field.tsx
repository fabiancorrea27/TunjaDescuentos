import Link from "next/link";

// The authorization checkbox both public forms share. Unmarked on purpose:
// a pre-checked box is not informed consent.
export function ConsentField({
  checked,
  error,
}: {
  checked: boolean;
  error?: string;
}) {
  const errorId = "consent-error";

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-start gap-2.5">
        <input
          aria-describedby={error ? errorId : undefined}
          aria-invalid={error ? true : undefined}
          className="accent-accent mt-0.5 size-4 shrink-0"
          defaultChecked={checked}
          id="consent"
          name="consent"
          type="checkbox"
          value="on"
        />
        <label className="text-ink text-sm" htmlFor="consent">
          He leído y acepto la{" "}
          <Link className="underline underline-offset-4" href="/privacidad">
            política de privacidad
          </Link>
          .
        </label>
      </div>
      {error ? (
        <p className="text-danger text-sm" id={errorId}>
          {error}
        </p>
      ) : null}
    </div>
  );
}
