"use client";

import { useActionState, useCallback, useEffect } from "react";
import { useFormStatus } from "react-dom";

import {
  archiveCityAction,
  archiveNeighbourhoodAction,
  archiveZoneAction,
  createCityAction,
  createNeighbourhoodAction,
  createZoneAction,
  saveCityEditAction,
  saveNeighbourhoodEditAction,
  saveZoneEditAction,
  unarchiveCityAction,
  unarchiveNeighbourhoodAction,
  unarchiveZoneAction,
} from "./actions";
import { useToast } from "@/components/toast";
import type { LocationFormState } from "@/lib/locations/catalog";
import type {
  AdminCity,
  AdminNeighbourhood,
  AdminZone,
} from "@/lib/locations/repository";

const idle: LocationFormState = { status: "idle" };

function useSavedToast(state: LocationFormState, message: string): void {
  const toast = useToast();

  useEffect(() => {
    if (state.status === "ok") toast(message);
  }, [message, state, toast]);
}

type Action = (
  state: LocationFormState,
  formData: FormData,
) => Promise<LocationFormState>;

function SubmitButton({
  label,
  pendingLabel,
  variant = "primary",
}: {
  label: string;
  pendingLabel: string;
  variant?: "primary" | "link";
}) {
  const { pending } = useFormStatus();
  return (
    <button
      className={
        variant === "link"
          ? "text-muted hover:text-ink inline-flex min-h-11 items-center text-sm underline underline-offset-4 disabled:opacity-60"
          : "bg-accent text-canvas hover:bg-accent-strong inline-flex min-h-11 items-center justify-center rounded-lg px-4 text-sm font-medium transition-[background-color] disabled:opacity-70"
      }
      disabled={pending}
      type="submit"
    >
      {pending ? pendingLabel : label}
    </button>
  );
}

function Field({
  id,
  name,
  label,
  defaultValue,
  error,
  hint,
  type = "text",
}: {
  id: string;
  name: string;
  label: string;
  defaultValue?: string | number;
  error?: string;
  hint?: string;
  type?: "text" | "number";
}) {
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-ink text-sm font-medium" htmlFor={id}>
        {label}
      </label>
      <input
        aria-describedby={error ? errorId : hint ? hintId : undefined}
        aria-invalid={error ? true : undefined}
        className="border-line bg-surface text-ink h-11 w-full rounded-lg border px-3 text-base"
        defaultValue={defaultValue}
        id={id}
        name={name}
        type={type}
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

function SelectField({
  id,
  name,
  label,
  defaultValue,
  error,
  children,
}: {
  id: string;
  name: string;
  label: string;
  defaultValue?: string;
  error?: string;
  children: React.ReactNode;
}) {
  const errorId = `${id}-error`;
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-ink text-sm font-medium" htmlFor={id}>
        {label}
      </label>
      <select
        aria-describedby={error ? errorId : undefined}
        aria-invalid={error ? true : undefined}
        className="border-line bg-surface text-ink h-11 w-full rounded-lg border px-3 text-base"
        defaultValue={defaultValue}
        id={id}
        name={name}
      >
        {children}
      </select>
      {error ? (
        <p className="text-danger text-sm" id={errorId}>
          {error}
        </p>
      ) : null}
    </div>
  );
}

function FormMessage({ state }: { state: LocationFormState }) {
  if (state.status === "ok") {
    return (
      <p className="text-sm" role="status">
        Guardado.
      </p>
    );
  }
  if (state.status === "error") {
    return (
      <p className="text-danger text-sm" role="alert">
        {state.message}
      </p>
    );
  }
  if (state.status === "invalid") {
    return (
      <p className="text-danger text-sm" role="alert">
        Revisa los campos marcados.
      </p>
    );
  }
  return null;
}

export function CreateCityForm() {
  const [state, submit] = useActionState(createCityAction, idle);
  useSavedToast(state, "Ciudad creada.");
  const errors = state.errors ?? {};
  return (
    <form
      action={submit}
      aria-label="Crear ciudad"
      className="flex flex-col gap-4"
      noValidate
    >
      <FormMessage state={state} />
      <div className="grid gap-4 sm:grid-cols-3">
        <Field
          error={errors.id}
          hint="Minúsculas y guiones; sale en /{ciudad}."
          id="city-create-id"
          label="Identificador"
          name="id"
        />
        <Field error={errors.name} id="city-create-name" label="Nombre" name="name" />
        <Field
          error={errors.department}
          id="city-create-department"
          label="Departamento"
          name="department"
        />
      </div>
      <div>
        <SubmitButton label="Crear ciudad" pendingLabel="Creando…" />
      </div>
    </form>
  );
}

export function EditCityForm({ city }: { city: AdminCity }) {
  const [state, submit] = useActionState(saveCityEditAction, idle);
  useSavedToast(state, "Cambios guardados.");
  const errors = state.errors ?? {};
  return (
    <form action={submit} aria-label={`Editar ciudad ${city.name}`} className="flex flex-col gap-4" noValidate>
      <input name="id" type="hidden" value={city.id} />
      <FormMessage state={state} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          defaultValue={city.name}
          error={errors.name}
          id={`${city.id}-city-name`}
          label="Nombre"
          name="name"
        />
        <Field
          defaultValue={city.department}
          error={errors.department}
          id={`${city.id}-city-department`}
          label="Departamento"
          name="department"
        />
      </div>
      <div>
        <SubmitButton label="Guardar" pendingLabel="Guardando…" />
      </div>
    </form>
  );
}

export function CreateZoneForm({ cityId }: { cityId: string }) {
  const [state, submit] = useActionState(createZoneAction, idle);
  useSavedToast(state, "Zona creada.");
  const errors = state.errors ?? {};
  return (
    <form action={submit} aria-label="Crear zona" className="flex flex-col gap-4" noValidate>
      <input name="cityId" type="hidden" value={cityId} />
      <FormMessage state={state} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field error={errors.slug} id="zone-create-slug" label="Identificador" name="slug" />
        <Field error={errors.label} id="zone-create-label" label="Nombre" name="label" />
      </div>
      <div>
        <SubmitButton label="Crear zona" pendingLabel="Creando…" />
      </div>
    </form>
  );
}

export function EditZoneForm({ zone }: { zone: AdminZone }) {
  const [state, submit] = useActionState(saveZoneEditAction, idle);
  useSavedToast(state, "Cambios guardados.");
  const errors = state.errors ?? {};
  return (
    <form action={submit} aria-label={`Editar zona ${zone.label}`} className="flex flex-col gap-4" noValidate>
      <input name="id" type="hidden" value={zone.id} />
      <input name="cityId" type="hidden" value={zone.cityId} />
      <FormMessage state={state} />
      <div className="grid gap-4 sm:max-w-md">
        <Field
          defaultValue={zone.label}
          error={errors.label}
          id={`${zone.id}-zone-label`}
          label="Nombre"
          name="label"
        />
      </div>
      <div>
        <SubmitButton label="Guardar" pendingLabel="Guardando…" />
      </div>
    </form>
  );
}

export function CreateNeighbourhoodForm({
  cityId,
  zones,
}: {
  cityId: string;
  zones: AdminZone[];
}) {
  const [state, submit] = useActionState(createNeighbourhoodAction, idle);
  useSavedToast(state, "Barrio creado.");
  const errors = state.errors ?? {};
  return (
    <form action={submit} aria-label="Crear barrio" className="flex flex-col gap-4" noValidate>
      <input name="cityId" type="hidden" value={cityId} />
      <FormMessage state={state} />
      <div className="grid gap-4 sm:grid-cols-3">
        <SelectField
          error={errors.zone}
          id="neighbourhood-create-zone"
          label="Zona"
          name="zone"
        >
          <option disabled value="">
            Elige una zona
          </option>
          {zones.map((zone) => (
            <option key={zone.id} value={zone.slug}>
              {zone.label}
              {zone.archived ? " (archivada)" : ""}
            </option>
          ))}
        </SelectField>
        <Field
          error={errors.slug}
          id="neighbourhood-create-slug"
          label="Identificador"
          name="slug"
        />
        <Field
          error={errors.label}
          id="neighbourhood-create-label"
          label="Nombre"
          name="label"
        />
      </div>
      <div>
        <SubmitButton label="Crear barrio" pendingLabel="Creando…" />
      </div>
    </form>
  );
}

export function EditNeighbourhoodForm({
  neighbourhood,
  zones,
}: {
  neighbourhood: AdminNeighbourhood;
  zones: AdminZone[];
}) {
  const [state, submit] = useActionState(saveNeighbourhoodEditAction, idle);
  useSavedToast(state, "Cambios guardados.");
  const errors = state.errors ?? {};
  return (
    <form action={submit} aria-label={`Editar barrio ${neighbourhood.label}`} className="flex flex-col gap-4" noValidate>
      <input name="id" type="hidden" value={neighbourhood.id} />
      <input name="cityId" type="hidden" value={neighbourhood.cityId} />
      <FormMessage state={state} />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          defaultValue={neighbourhood.zone}
          error={errors.zone}
          id={`${neighbourhood.id}-neighbourhood-zone`}
          label="Zona"
          name="zone"
        >
          {zones.map((zone) => (
            <option key={zone.id} value={zone.slug}>
              {zone.label}
              {zone.archived ? " (archivada)" : ""}
            </option>
          ))}
          {zones.some((zone) => zone.slug === neighbourhood.zone) ? null : (
            <option value={neighbourhood.zone}>
              {neighbourhood.zone} (anterior)
            </option>
          )}
        </SelectField>
        <Field
          defaultValue={neighbourhood.label}
          error={errors.label}
          id={`${neighbourhood.id}-neighbourhood-label`}
          label="Nombre"
          name="label"
        />
      </div>
      <div>
        <SubmitButton label="Guardar" pendingLabel="Guardando…" />
      </div>
    </form>
  );
}

function ArchiveToggle({
  action,
  archived,
  cityId,
  id,
  successMessage,
}: {
  action: Action;
  archived: boolean;
  cityId?: string;
  id: string;
  successMessage: string;
}) {
  const toast = useToast();
  const [state, submit] = useActionState(
    useCallback(
      async (
        previous: LocationFormState,
        formData: FormData,
      ): Promise<LocationFormState> => {
        const next = await action(previous, formData);
        if (next.status === "ok") toast(successMessage);
        return next;
      },
      [action, successMessage, toast],
    ),
    idle,
  );
  return (
    <form action={submit} className="flex flex-col items-end gap-1">
      <input name="id" type="hidden" value={id} />
      {cityId === undefined ? null : (
        <input name="cityId" type="hidden" value={cityId} />
      )}
      <SubmitButton
        label={archived ? "Desarchivar" : "Archivar"}
        pendingLabel={archived ? "Desarchivando…" : "Archivando…"}
        variant="link"
      />
      {state.status === "error" ? (
        <p className="text-danger max-w-60 text-right text-xs" role="alert">
          {state.message}
        </p>
      ) : null}
    </form>
  );
}

export function CityArchiveToggle({ city }: { city: AdminCity }) {
  return (
    <ArchiveToggle
      action={city.archived ? unarchiveCityAction : archiveCityAction}
      archived={city.archived}
      id={city.id}
      successMessage={city.archived ? "Ciudad desarchivada." : "Ciudad archivada."}
    />
  );
}

export function ZoneArchiveToggle({ zone }: { zone: AdminZone }) {
  return (
    <ArchiveToggle
      action={zone.archived ? unarchiveZoneAction : archiveZoneAction}
      archived={zone.archived}
      cityId={zone.cityId}
      id={zone.id}
      successMessage={zone.archived ? "Zona desarchivada." : "Zona archivada."}
    />
  );
}

export function NeighbourhoodArchiveToggle({
  neighbourhood,
}: {
  neighbourhood: AdminNeighbourhood;
}) {
  return (
    <ArchiveToggle
      action={
        neighbourhood.archived
          ? unarchiveNeighbourhoodAction
          : archiveNeighbourhoodAction
      }
      archived={neighbourhood.archived}
      cityId={neighbourhood.cityId}
      id={neighbourhood.id}
      successMessage={
        neighbourhood.archived
          ? "Barrio desarchivado."
          : "Barrio archivado."
      }
    />
  );
}
