import { useEffect, useId, useRef, useState } from 'react'
import { Camera, Loader2, Stamp, Trash2, Upload, X } from 'lucide-react'
import { closeTopLayerDialog } from '../utils/dialogHelpers'
import { compressImage, formatFileSize } from '../utils/imageCompression'

const MAX_NOTE_LENGTH = 140

function MemoryContent({ trip, titleId, onRequestClose, onConfirm }) {
  const fileInputRef = useRef(null)
  const noteFieldId = useId()

  const [photoUrl, setPhotoUrl] = useState(() => trip?.photoUrl ?? '')
  const [photoNote, setPhotoNote] = useState(() => trip?.photoNote ?? '')
  const [photoSize, setPhotoSize] = useState(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')
  const [saveError, setSaveError] = useState('')

  const handleFile = async (event) => {
    const file = event.target.files?.[0]
    // Permite volver a elegir el mismo archivo más adelante.
    event.target.value = ''
    if (!file) return

    setError('')
    setIsProcessing(true)
    try {
      const result = await compressImage(file)
      setPhotoUrl(result.dataUrl)
      setPhotoSize(result.size)
    } catch (err) {
      setError(err?.message ?? 'No pudimos procesar esa imagen. Prueba con otra.')
    } finally {
      setIsProcessing(false)
    }
  }

  const handleRemovePhoto = () => {
    setPhotoUrl('')
    setPhotoSize(null)
    setError('')
  }

  const finish = async (payload) => {
    setIsSaving(true)
    setSaveError('')
    try {
      await onConfirm(payload)
    } catch {
      setSaveError('No pudimos guardar el recuerdo. Revisá la conexión e intentá de nuevo.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    if (isProcessing || isSaving) return
    finish({ photoUrl: photoUrl || null, photoNote: photoNote.trim() })
  }

  const handleSkipPhoto = () => {
    if (isProcessing || isSaving) return
    finish({ photoUrl: null, photoNote: photoNote.trim() })
  }

  const busy = isProcessing || isSaving

  return (
    <form
      aria-labelledby={titleId}
      noValidate
      onSubmit={handleSubmit}
      className="max-h-[72dvh] space-y-5 overflow-y-auto px-5 py-5 sm:px-6"
    >
      <div className="rounded-2xl bg-cream-deep/50 p-3.5">
        <p className="label-caps text-[10px] text-ink-soft">Sellando el recuerdo</p>
        <p className="mt-1 text-sm leading-snug font-semibold text-ink">{trip?.title}</p>
        {trip?.location && <p className="mt-0.5 text-xs text-ink-soft">{trip.location}</p>}
      </div>

      {/* Foto opcional */}
      <div className="space-y-2">
        <p className="text-sm font-semibold text-ink">
          Foto del recuerdo <span className="font-normal text-ink-soft">(opcional)</span>
        </p>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={handleFile}
        />

        {photoUrl ? (
          <div className="space-y-2.5">
            <figure className="mx-auto w-full max-w-[240px] rotate-1 rounded-[4px] bg-[#FFFDF8] p-2.5 pb-7 shadow-lift ring-1 ring-sand/70">
              <img
                src={photoUrl}
                alt={`Recuerdo de ${trip?.title ?? 'viaje'}`}
                className="h-44 w-full rounded-[2px] object-cover"
              />
              <figcaption className="mt-2 line-clamp-2 px-1 text-center text-[11px] leading-snug text-ink-soft italic">
                {photoNote.trim() || 'Nuestro recuerdo'}
              </figcaption>
            </figure>

            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={busy}
                className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border border-sand bg-cream px-4 py-2 text-xs font-semibold text-ink transition-colors hover:bg-amber-soft/60 disabled:cursor-not-allowed disabled:opacity-65"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                Cambiar foto
              </button>
              <button
                type="button"
                onClick={handleRemovePhoto}
                disabled={busy}
                className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border border-sand bg-paper px-4 py-2 text-xs font-semibold text-ink-soft transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-65"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Quitar
              </button>
            </div>

            {photoSize != null && (
              <p className="text-center text-[11px] text-ink-soft">
                Optimizada a {formatFileSize(photoSize)}
              </p>
            )}
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={busy}
            className="flex min-h-32 w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-sand bg-cream/50 px-4 py-6 text-center transition-colors hover:border-amber/70 hover:bg-amber-soft/40 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isProcessing ? (
              <>
                <Loader2 className="h-6 w-6 animate-spin text-amber-deep" aria-hidden="true" />
                <span className="text-sm font-semibold text-ink">Comprimiendo foto…</span>
              </>
            ) : (
              <>
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-amber-soft text-cocoa">
                  <Upload className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="text-sm font-semibold text-ink">Subir o tomar una foto</span>
                <span className="text-xs text-ink-soft">
                  Se optimiza automáticamente a menos de 100 KB
                </span>
              </>
            )}
          </button>
        )}

        {error && (
          <p role="alert" className="text-xs font-medium text-red-700">
            {error}
          </p>
        )}
      </div>

      {/* Nota breve opcional */}
      <div className="flex flex-col gap-1.5">
        <label htmlFor={noteFieldId} className="text-sm font-semibold text-ink">
          Nota de recuerdo <span className="font-normal text-ink-soft">(opcional)</span>
        </label>
        <textarea
          id={noteFieldId}
          name="photoNote"
          rows={3}
          maxLength={MAX_NOTE_LENGTH}
          value={photoNote}
          onChange={(event) => setPhotoNote(event.target.value)}
          placeholder="Ej. El atardecer desde el mirador, con pastelitos calentitos."
          className="min-h-24 w-full resize-y rounded-2xl border border-sand bg-cream/50 px-4 py-3 text-ink placeholder:text-ink-soft/60 focus:border-amber focus:bg-paper focus:ring-4 focus:ring-amber/15 focus:outline-none"
        />
        <span className="self-end text-[11px] text-ink-soft">
          {photoNote.length}/{MAX_NOTE_LENGTH}
        </span>
      </div>

      {!photoUrl && (
        <button
          type="button"
          onClick={handleSkipPhoto}
          disabled={busy}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-1 py-1 text-xs font-semibold text-cocoa underline decoration-amber decoration-2 underline-offset-4 transition-colors hover:text-cocoa-deep disabled:cursor-not-allowed disabled:opacity-60"
        >
          Prefiero completar sin foto
        </button>
      )}

      {saveError && (
        <p
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700"
        >
          {saveError}
        </p>
      )}

      {/* Acciones */}
      <div className="sticky bottom-0 z-10 -mx-5 flex flex-col-reverse gap-2.5 border-t border-sand bg-paper/95 px-5 py-3 backdrop-blur-sm sm:-mx-6 sm:flex-row sm:justify-end sm:px-6">
        <button
          type="button"
          onClick={onRequestClose}
          disabled={isSaving}
          className="inline-flex min-h-12 cursor-pointer items-center justify-center rounded-full border border-sand bg-cream px-5 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-amber-soft/60 disabled:cursor-not-allowed disabled:opacity-65"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={busy}
          className="inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-full bg-amber px-6 py-2.5 text-sm font-semibold text-cocoa-deep shadow-soft transition-colors hover:bg-amber-deep hover:text-paper disabled:cursor-not-allowed disabled:opacity-65"
        >
          <Stamp className="h-4 w-4" aria-hidden="true" />
          {isSaving ? 'Guardando…' : photoUrl ? 'Guardar recuerdo' : 'Completar viaje'}
        </button>
      </div>
    </form>
  )
}

export default function TripMemoryModal({ isOpen, trip, onClose, onConfirm }) {
  const dialogRef = useRef(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (isOpen && !dialog.open) {
      dialog.showModal()
    } else if (!isOpen && dialog.open) {
      closeTopLayerDialog(dialog)
    }
  }, [isOpen])

  const handleRequestClose = () => {
    closeTopLayerDialog(dialogRef.current, () => {
      onClose()
    })
  }

  const handleCancel = (event) => {
    event.preventDefault()
    handleRequestClose()
  }

  const contentKey = isOpen ? (trip?.id ?? 'memory') : 'closed'

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={handleCancel}
      className="trip-dialog p-3 sm:p-4"
    >
      <div className="relative overflow-hidden rounded-card border border-sand/80 bg-paper shadow-lift">
        <div className="warm-ribbon h-1.5 w-full" aria-hidden="true" />

        <div className="flex items-center justify-between gap-3 border-b border-sand/70 bg-cream/60 px-5 py-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-soft text-cocoa">
              <Camera className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="label-caps text-[10px] text-cocoa">¡Viaje cumplido!</p>
              <h1 id={titleId} className="text-lg font-bold text-ink break-words sm:text-xl">
                Guarda el recuerdo
              </h1>
            </div>
          </div>

          <button
            type="button"
            onClick={handleRequestClose}
            aria-label="Cerrar"
            className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink-soft transition-colors hover:bg-amber-soft hover:text-cocoa"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <MemoryContent
          key={contentKey}
          trip={trip}
          titleId={titleId}
          onRequestClose={handleRequestClose}
          onConfirm={onConfirm}
        />
      </div>
    </dialog>
  )
}
