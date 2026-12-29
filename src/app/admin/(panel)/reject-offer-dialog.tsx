"use client";

import { useId, useRef } from "react";

import { moderateOffer } from "@/app/admin/actions";
import { PendingButton } from "@/components/pending-button";
import { ToastForm } from "@/components/toast-form";

export function RejectOfferDialog({
  offerId,
  offerTitle,
}: {
  offerId: string;
  offerTitle: string;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  return (
    <>
      <button
        className="text-muted hover:text-danger inline-flex min-h-11 items-center text-sm underline underline-offset-4"
        onClick={() => dialogRef.current?.showModal()}
        type="button"
      >
        Rechazar
      </button>
      <dialog
        aria-labelledby={titleId}
        className="border-line bg-canvas text-ink m-auto w-[calc(100%-2rem)] max-w-md rounded-xl border p-6"
        ref={dialogRef}
      >
        <ToastForm
          action={moderateOffer}
          className="flex flex-col gap-4"
          message="Oferta rechazada."
        >
          <input name="id" type="hidden" value={offerId} />
          <input name="decision" type="hidden" value="rejected" />
          <h2 className="text-lg font-semibold tracking-tight" id={titleId}>
            ¿Rechazar esta oferta?
          </h2>
          <p className="text-muted text-sm text-pretty">
            «{offerTitle}» no se publicará y no se puede recuperar desde el
            panel. Esta acción queda en el historial.
          </p>
          <div className="flex flex-wrap justify-end gap-3">
            <button
              className="border-line text-ink hover:bg-surface inline-flex min-h-11 items-center rounded-lg border px-4 text-sm"
              onClick={() => dialogRef.current?.close()}
              type="button"
            >
              Cancelar
            </button>
            <PendingButton
              className="border-danger text-danger hover:bg-surface inline-flex min-h-11 items-center rounded-lg border px-4 text-sm font-medium"
              pendingLabel="Rechazando…"
            >
              Rechazar oferta
            </PendingButton>
          </div>
        </ToastForm>
      </dialog>
    </>
  );
}
