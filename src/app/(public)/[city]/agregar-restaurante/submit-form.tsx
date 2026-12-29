"use client";

import { useActionState, useSyncExternalStore } from "react";
import { useFormStatus } from "react-dom";

import { ConsentField } from "@/components/consent-field";
import { LocationFields, type LocationCityOption } from "@/components/location-fields";
import type { CityCatalog, CityRef } from "@/lib/locations/catalog";
import { RESTAURANT_CATEGORIES } from "@/lib/restaurants/options";
import type { RestaurantSubmissionState } from "@/lib/restaurants/submission";

type SubmitAction = (
  state: RestaurantSubmissionState,
  formData: FormData,
) => Promise<RestaurantSubmissionState>;

const initialState: RestaurantSubmissionState = { status: "idle" };

// Module-level so the identity is stable across renders: an inline `subscribe`
// would resubscribe on every one of them.
const subscribe = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <button
      className="bg-accent text-canvas hover:bg-accent-strong mt-2 inline-flex min-h-11 items-center justify-center rounded-lg px-4 py-2 text-sm font-medium transition-[background-color] disabled:opacity-70"
      disabled={pending}
      type="submit"
    >
      {pending ? "Enviando…" : "Enviar restaurante"}
    </button>
  );
}

type FieldProps = {
  name: string;
  label: string;
  error?: string;
  hint?: string;
  initial?: string;
};

function FieldError({ id, message }: { id: string; message: string }) {
  return (
    <p className="text-danger text-sm" id={id}>
      {message}
    </p>
  );
}

function TextField({ name, label, error, hint, initial }: FieldProps) {
  const errorId = `${name}-error`;
  const hintId = `${name}-hint`;

  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-ink text-sm font-medium" htmlFor={name}>
        {label}
      </label>
      <input
        aria-describedby={error ? errorId : hint ? hintId : undefined}
        aria-invalid={error ? true : undefined}
        className="border-line bg-surface text-ink h-11 rounded-lg border px-3 text-base"
        defaultValue={initial}
        id={name}
        name={name}
        type="text"
      />
      {hint ? (
        <p className="text-muted text-xs" id={hintId}>
          {hint}
        </p>
      ) : null}
      {error ? <FieldError id={errorId} message={error} /> : null}
    </div>
  );
}

type SelectOption = { value: string; label: string };

type SelectFieldProps = {
  name: string;
  label: string;
  hint?: string;
  error?: string;
  initial?: string;
  placeholder: string;
  options?: readonly SelectOption[];
  groups?: readonly { label: string; options: readonly SelectOption[] }[];
};

function SelectField({
  name,
  label,
  hint,
  error,
  initial,
  placeholder,
  options,
  groups,
}: SelectFieldProps) {
  const errorId = `${name}-error`;
  const hintId = `${name}-hint`;

  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-ink text-sm font-medium" htmlFor={name}>
        {label}
      </label>
      <select
        aria-describedby={error ? errorId : hint ? hintId : undefined}
        aria-invalid={error ? true : undefined}
        className="border-line bg-surface text-ink h-11 rounded-lg border px-3 text-base"
        defaultValue={initial}
        id={name}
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
      {error ? <FieldError id={errorId} message={error} /> : null}
    </div>
  );
}

// Mirrors the real form's field order and sizes so the page does not jump when
// the fields arrive.
function FormSkeleton() {
  return (
    <div
      aria-busy="true"
      className="mt-8 flex flex-col gap-8"
      data-testid="form-skeleton"
    >
      <div className="border-line flex flex-col gap-5 border-t pt-6">
        {[0, 1, 2, 3].map((index) => (
          <div className="flex flex-col gap-1.5" key={index}>
            <div className="bg-line h-5 w-32 animate-pulse rounded" />
            <div className="bg-line h-11 w-full animate-pulse rounded-lg" />
            <div className="bg-line h-4 w-56 animate-pulse rounded" />
          </div>
        ))}
      </div>

      {/* The submit button carries `mt-2` of its own. */}
      <div className="bg-line mt-2 h-11 w-full animate-pulse rounded-lg" />
      <span className="sr-only">Cargando el formulario</span>
    </div>
  );
}

export function RestaurantSubmitForm({
  action,
  catalog,
  city,
}: {
  action: SubmitAction;
  catalog: CityCatalog;
  city: CityRef;
}) {
  const [state, submit] = useActionState(action, initialState);
  // The server action needs React to send the form, so rendering the fields
  // before hydration only offers a button that does nothing.
  const hydrated = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot,
  );

  if (!hydrated) {
    return <FormSkeleton />;
  }

  const errors = state.status === "invalid" ? state.errors : {};
  const sent =
    state.status === "invalid" || state.status === "error"
      ? state.values
      : undefined;
  const attempt =
    state.status === "invalid" || state.status === "error" ? state.attempt : 0;
  const initial = (name: string) => sent?.[name] ?? "";

  return (
    <form
      action={submit}
      className="mt-8 flex flex-col gap-8"
      key={attempt}
      noValidate
    >
      {state.status === "error" ? (
        <p className="text-danger text-sm" role="alert">
          {state.message}
        </p>
      ) : null}

      <fieldset className="border-line flex flex-col gap-5 border-t pt-6">
        <legend className="sr-only">El restaurante</legend>

        <TextField
          error={errors.name}
          hint="El nombre que verá quien visite el sitio."
          initial={initial("name")}
          label="Nombre"
          name="name"
        />

        <SelectField
          error={errors.category}
          hint="De la lista, para que el filtro público no se parta en dos."
          initial={initial("category")}
          label="Categoría"
          name="category"
          options={RESTAURANT_CATEGORIES}
          placeholder="Elige la categoría"
        />

        <LocationFields
          cities={[
            {
              id: city.id,
              name: city.name,
              department: city.department,
              zones: catalog.zones,
              neighbourhoods: catalog.neighbourhoods,
            } satisfies LocationCityOption,
          ]}
          cityId={city.id}
          errors={{ zone: errors.zone, neighbourhood: errors.neighbourhood }}
          includeCity={false}
          neighbourhood={initial("neighbourhood")}
          zone={initial("zone")}
        />

        <TextField
          error={errors.account}
          hint="La cuenta de Instagram sin el @. Es la que el sitio usa para traer sus ofertas."
          initial={initial("account")}
          label="Cuenta de Instagram"
          name="account"
        />
      </fieldset>

      <ConsentField
        checked={initial("consent") === "on"}
        error={errors.consent}
      />

      <SubmitButton />
    </form>
  );
}
