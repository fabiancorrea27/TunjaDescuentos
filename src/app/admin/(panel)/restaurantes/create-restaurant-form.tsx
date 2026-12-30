"use client";

import { useActionState, useEffect } from "react";
import { useFormStatus } from "react-dom";

import { createRestaurantAction } from "@/app/admin/actions";
import { LocationFields } from "@/components/location-fields";
import { useToast } from "@/components/toast";
import type { LocationCatalogOptions } from "@/lib/locations/catalog";
import type { CreateRestaurantState } from "@/lib/restaurants/draft";
import { RESTAURANT_CATEGORIES } from "@/lib/restaurants/options";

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
        className="border-line bg-surface text-ink h-11 w-full rounded-lg border px-3 text-base"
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

type SelectOption = { value: string; label: string };

type SelectFieldProps = {
  id: string;
  name: string;
  label: string;
  hint?: string;
  error?: string;
  placeholder: string;
  // Either a flat list (categories) or grouped by zone, which is how the 145
  // neighbourhoods stay readable.
  options?: readonly SelectOption[];
  groups?: readonly { label: string; options: readonly SelectOption[] }[];
};

function SelectField({
  id,
  name,
  label,
  hint,
  error,
  placeholder,
  options,
  groups,
}: SelectFieldProps) {
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const describedBy = error ? errorId : hint ? hintId : undefined;

  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-ink text-sm font-medium" htmlFor={id}>
        {label}
      </label>
      <select
        aria-describedby={describedBy}
        aria-invalid={error ? true : undefined}
        className="border-line bg-surface text-ink h-11 w-full rounded-lg border px-3 text-base"
        defaultValue=""
        id={id}
        name={name}
      >
        <option disabled value="">
          {placeholder}
        </option>
        {options?.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
        {groups?.map((group) => (
          <optgroup key={group.label} label={group.label}>
            {group.options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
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

export function CreateRestaurantForm({
  locations,
}: {
  locations: LocationCatalogOptions["cities"];
}) {
  const [state, action] = useActionState(createRestaurantAction, initialState);
  const toast = useToast();
  const errors = state.status === "invalid" ? state.errors : {};

  useEffect(() => {
    if (state.status !== "ok") return;
    toast(`${state.name} ya está en el directorio.`);
  }, [state, toast]);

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
        <legend className="text-muted mb-1 text-[0.6875rem] font-medium tracking-[0.1em] uppercase">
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
        <SelectField
          error={errors.category}
          hint="De la lista, para que el filtro público no se parta en dos."
          id="category"
          label="Categoría"
          name="category"
          options={RESTAURANT_CATEGORIES}
          placeholder="Elige la categoría"
        />
        <LocationFields
          cities={locations}
          cityId=""
          errors={{
            cityId: errors.cityId,
            zone: errors.zone,
            neighbourhood: errors.neighbourhood,
          }}
          includeCity
        />
      </fieldset>

      <fieldset className="border-line flex flex-col gap-4 border-t pt-5">
        <legend className="text-muted mb-1 text-[0.6875rem] font-medium tracking-[0.1em] uppercase">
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
