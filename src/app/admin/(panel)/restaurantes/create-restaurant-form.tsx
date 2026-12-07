"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";

import { createRestaurantAction } from "@/app/admin/actions";
import type { CreateRestaurantState } from "@/lib/restaurants/draft";

const initialState: CreateRestaurantState = { status: "idle" };

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <button
      className="bg-accent text-canvas hover:bg-accent-strong inline-flex min-h-11 items-center justify-center rounded-lg px-4 text-sm font-medium transition-[background-color] disabled:opacity-70"
      disabled={pending}
      type="submit"
    >
      {pending ? "Creando…" : "Crear restaurante"}
    </button>
  );
}

type FieldProps = {
  id: string;
  name: string;
  label: string;
  hint?: string;
  defaultValue?: string;
  error?: string;
  required?: boolean;
};

function Field({
  id,
  name,
  label,
  hint,
  defaultValue,
  error,
  required = false,
}: FieldProps) {
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const describedBy = error ? errorId : hint ? hintId : undefined;

  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-ink text-sm font-medium" htmlFor={id}>
        {label}
      </label>
      <input
        aria-describedby={describedBy}
        aria-invalid={error ? true : undefined}
        className="border-line bg-surface text-ink h-11 rounded-lg border px-3 text-base"
        defaultValue={defaultValue}
        id={id}
        name={name}
        required={required}
        type="text"
      />
      {hint ? (
        <p className="text-muted text-xs" id={hintId}>
          {hint}
        </p>
      ) : null}
      {error ? (
        <p className="text-danger text-sm" id={errorId}>
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function CreateRestaurantForm() {
  const [state, action] = useActionState(createRestaurantAction, initialState);
  const errors = state.status === "invalid" ? state.errors : {};

  return (
    <form
      action={action}
      aria-label="Crear restaurante"
      className="mt-6 flex flex-col gap-6"
      noValidate
    >
      {state.status === "ok" ? (
        <p className="text-sm" role="status">
          {state.name} ya está en el directorio. Las ofertas de su cuenta entrarán
          en la próxima entrega del scraper.
        </p>
      ) : null}
      {state.status === "error" ? (
        <p className="text-danger text-sm" role="alert">
          {state.message}
        </p>
      ) : null}

      <fieldset className="flex flex-col gap-4">
        <legend className="text-muted mb-1 text-[0.625rem] tracking-[0.1em] uppercase">
          Lo que se publica
        </legend>

        <Field
          error={errors.name}
          hint="El nombre que verá quien visite el sitio."
          id="name"
          label="Nombre"
          name="name"
          required
        />
        <Field
          error={errors.category}
          hint="Por ejemplo: parrilla, cafetería, postres."
          id="category"
          label="Categoría"
          name="category"
          required
        />
        <Field
          error={errors.zone}
          hint="Opcional. Por ejemplo: Centro, Norte, UPTC."
          id="zone"
          label="Zona"
          name="zone"
        />
      </fieldset>

      <fieldset className="border-line flex flex-col gap-4 border-t pt-5">
        <legend className="text-muted mb-1 text-[0.625rem] tracking-[0.1em] uppercase">
          Cómo se vincula con el scraper
        </legend>

        <Field
          error={errors.account}
          hint="La cuenta de Instagram sin el @. Es la que el ingest busca para asignarle las ofertas."
          id="account"
          label="Cuenta de Instagram"
          name="account"
        />
        <Field
          error={errors.id}
          hint="Minúsculas y guiones. Sale en la URL: /restaurantes/tu-identificador"
          id="id"
          label="Identificador"
          name="id"
          required
        />
      </fieldset>

      <SubmitButton />
    </form>
  );
}
