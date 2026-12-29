"use client";

import { useActionState, useEffect } from "react";
import { useFormStatus } from "react-dom";

import { saveOfferEdit } from "@/app/admin/actions";
import { useToast } from "@/components/toast";
import type { EditState } from "@/lib/moderation/edit";
import type { PublishedOffer } from "@/lib/moderation/published";

const initialState: EditState = { status: "idle" };

function SaveButton() {
  const { pending } = useFormStatus();

  return (
    <button
      className="bg-accent text-canvas hover:bg-accent-strong inline-flex min-h-11 items-center justify-center self-start rounded-lg px-4 text-sm font-medium transition-[background-color] disabled:opacity-70"
      disabled={pending}
      type="submit"
    >
      {pending ? "Guardando…" : "Guardar cambios"}
    </button>
  );
}

type FieldProps = {
  id: string;
  name: string;
  label: string;
  defaultValue: string;
  error?: string;
  rows?: number;
  type?: string;
};

function FieldError({ id, message }: { id: string; message: string }) {
  return (
    <p className="text-danger text-sm" id={id}>
      {message}
    </p>
  );
}

function TextField({
  id,
  name,
  label,
  defaultValue,
  error,
  rows,
  type = "text",
}: FieldProps) {
  const errorId = `${id}-error`;

  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-ink text-sm font-medium" htmlFor={id}>
        {label}
      </label>
      {rows === undefined ? (
        <input
          aria-describedby={error ? errorId : undefined}
          aria-invalid={error ? true : undefined}
          className="border-line bg-surface text-ink h-11 w-full rounded-lg border px-3 text-base"
          defaultValue={defaultValue}
          id={id}
          name={name}
          type={type}
        />
      ) : (
        <textarea
          aria-describedby={error ? errorId : undefined}
          aria-invalid={error ? true : undefined}
          className="border-line bg-surface text-ink min-h-24 w-full rounded-lg border px-3 py-2 text-base"
          defaultValue={defaultValue}
          id={id}
          name={name}
          rows={rows}
        />
      )}
      {error ? <FieldError id={errorId} message={error} /> : null}
    </div>
  );
}

// Only the fields the form edits are read, so a pending offer and a published
// one can share the component without one pretending to be the other.
type EditableFields = Pick<
  PublishedOffer,
  "id" | "title" | "description" | "conditions" | "value" | "validFrom" | "validTo"
>;

export function EditOfferForm({ offer }: { offer: EditableFields }) {
  const [state, action] = useActionState(saveOfferEdit, initialState);
  const toast = useToast();
  const errors = state.status === "invalid" ? state.errors : {};

  useEffect(() => {
    if (state.status !== "ok") return;
    toast("Cambios guardados.");
  }, [state, toast]);

  return (
    <form action={action} className="mt-4 flex w-full max-w-5xl flex-col gap-6" noValidate>
      <input name="id" type="hidden" value={offer.id} />

      {state.status === "ok" ? (
        <p className="text-sm" role="status">
          Cambios guardados.
        </p>
      ) : null}
      {state.status === "error" ? (
        <p className="text-danger text-sm" role="alert">
          {state.message}
        </p>
      ) : null}

      {/* Two groups split by a rule, as in the submission form: the text a
          reader sees, then the dates. No rule above the first group because the
          disclosure this form sits inside already draws one. */}
      <fieldset className="flex flex-col gap-4">
        <legend className="text-muted mb-1 text-[0.6875rem] font-medium tracking-[0.1em] uppercase">
          Lo que se publica
        </legend>

        <div className="grid gap-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] sm:items-start">
          <TextField
            defaultValue={offer.title}
            error={errors.title}
            id={`${offer.id}-title`}
            label="Título"
            name="title"
          />
          <TextField
            defaultValue={offer.value}
            error={errors.value}
            id={`${offer.id}-value`}
            label="Valor"
            name="value"
          />
          <div className="grid gap-4 sm:col-span-2 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] sm:items-start">
            <TextField
              defaultValue={offer.description}
              error={errors.description}
              id={`${offer.id}-description`}
              label="Descripción"
              name="description"
              rows={3}
            />
            <TextField
              defaultValue={offer.conditions}
              error={errors.conditions}
              id={`${offer.id}-conditions`}
              label="Condiciones"
              name="conditions"
            />
          </div>
        </div>
      </fieldset>

      <fieldset className="border-line flex flex-col gap-4 border-t pt-5">
        <legend className="text-muted mb-1 text-[0.6875rem] font-medium tracking-[0.1em] uppercase">
          Vigencia
        </legend>

        <div className="grid gap-4 sm:grid-cols-[repeat(2,minmax(0,16rem))]">
          <TextField
            defaultValue={offer.validFrom}
            error={errors.validFrom}
            id={`${offer.id}-validFrom`}
            label="Empieza el"
            name="validFrom"
            type="date"
          />
          <TextField
            defaultValue={offer.validTo}
            error={errors.validTo}
            id={`${offer.id}-validTo`}
            label="Termina el"
            name="validTo"
            type="date"
          />
        </div>
      </fieldset>

      <SaveButton />
    </form>
  );
}
