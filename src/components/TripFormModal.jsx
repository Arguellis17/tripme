import { useEffect, useId, useRef, useState } from 'react'
import { X, Compass, MapPin } from 'lucide-react'
import { DEFAULT_LOCATIONS } from '../services/tripsService'
import { closeTopLayerDialog } from '../utils/dialogHelpers'

const LOCATION_OPTIONS = [...DEFAULT_LOCATIONS, 'Otro']

function getInitialLocationChoice(editingTrip) {
  if (!editingTrip) return 'Alemania'
  return DEFAULT_LOCATIONS.includes(editingTrip.location)
    ? editingTrip.location
    : 'Otro'
}

function getInitialCustomLocation(editingTrip) {
  if (!editingTrip) return ''
  return DEFAULT_LOCATIONS.includes(editingTrip.location)
    ? ''
    : editingTrip.location
}

function TripFormContent({ editingTrip, titleId, onRequestClose, onSave }) {
  const titleInputRef = useRef(null)
  const customLocationRef = useRef(null)
  const notesInputRef = useRef(null)

  const formId = useId()
  const titleFieldId = useId()
  const titleErrorId = useId()
  const customLocFieldId = useId()
  const customLocErrorId = useId()
  const seasonFieldId = useId()
  const notesFieldId = useId()
  const notesHintId = useId()
  const notesErrorId = useId()

  const [title, setTitle] = useState(() => editingTrip?.title ?? '')
  const [locationChoice, setLocationChoice] = useState(() =>
    getInitialLocationChoice(editingTrip)
  )
  const [customLocation, setCustomLocation] = useState(() =>
    getInitialCustomLocation(editingTrip)
  )
  const [bestSeason, setBestSeason] = useState(() => editingTrip?.bestSeason ?? '')
  const [notes, setNotes] = useState(() => editingTrip?.notes ?? '')
  const [touched, setTouched] = useState({})
  const [errors, setErrors] = useState({})
  const [isSaving, setIsSaving] = useState(false)
  const [submitError, setSubmitError] = useState('')

  const validateField = (field, values) => {
    if (field === 'title') {
      const trimmed = values.title.trim()
      if (!trimmed) return 'Escribe un nombre para este destino o plan.'
      if (trimmed.length < 3) return 'Usa al menos 3 caracteres.'
      return ''
    }
    if (field === 'customLocation') {
      if (values.locationChoice === 'Otro' && !values.customLocation.trim()) {
        return 'Indica el país o región del destino.'
      }
      return ''
    }
    if (field === 'notes') {
      if (!values.notes.trim()) {
        return 'Agrega al menos una idea (qué hacer, qué comer o por qué ir).'
      }
      return ''
    }
    return ''
  }

  const validateAll = () => {
    const values = { title, locationChoice, customLocation, notes }
    const nextErrors = {
      title: validateField('title', values),
      customLocation: validateField('customLocation', values),
      notes: validateField('notes', values),
    }
    setErrors(nextErrors)
    return nextErrors
  }

  const handleBlur = (field) => {
    setTouched((prev) => ({ ...prev, [field]: true }))
    const msg = validateField(field, { title, locationChoice, customLocation, notes })
    setErrors((prev) => ({ ...prev, [field]: msg }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const nextErrors = validateAll()
    setTouched({ title: true, customLocation: true, notes: true })

    if (nextErrors.title) {
      titleInputRef.current?.focus()
      return
    }
    if (nextErrors.customLocation) {
      customLocationRef.current?.focus()
      return
    }
    if (nextErrors.notes) {
      notesInputRef.current?.focus()
      return
    }

    const finalLocation =
      locationChoice === 'Otro' ? customLocation.trim() : locationChoice

    setIsSaving(true)
    setSubmitError('')
    try {
      await onSave({
        title: title.trim(),
        location: finalLocation,
        bestSeason: bestSeason.trim(),
        notes: notes.trim(),
      })
      onRequestClose()
    } catch {
      setSubmitError(
        'No pudimos guardar el destino. Revisá la conexión e intentá de nuevo.'
      )
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <form
      id={formId}
      aria-labelledby={titleId}
      noValidate
      onSubmit={handleSubmit}
      className="max-h-[75dvh] space-y-5 overflow-y-auto px-5 py-5 sm:px-6"
    >
      {/* Título */}
      <div className="flex flex-col gap-1.5">
        <label htmlFor={titleFieldId} className="text-sm font-semibold text-ink">
          Título del destino o plan{' '}
          <span className="text-amber-deep" aria-hidden="true">
            *
          </span>
        </label>
        <input
          ref={titleInputRef}
          id={titleFieldId}
          name="title"
          type="text"
          required
          maxLength={90}
          enterKeyHint="next"
          value={title}
          onChange={(e) => {
            setTitle(e.target.value)
            if (errors.title) setErrors((prev) => ({ ...prev, title: '' }))
          }}
          onBlur={() => handleBlur('title')}
          aria-invalid={touched.title && Boolean(errors.title)}
          aria-describedby={touched.title && errors.title ? titleErrorId : undefined}
          placeholder="Ej. Escapada a los Alpes y fondue"
          className="min-h-12 w-full rounded-2xl border border-sand bg-cream/50 px-4 py-3 text-ink placeholder:text-ink-soft/60 focus:border-amber focus:bg-paper focus:ring-4 focus:ring-amber/15 focus:outline-none"
        />
        {touched.title && errors.title && (
          <p id={titleErrorId} role="status" className="text-xs font-medium text-red-700">
            {errors.title}
          </p>
        )}
      </div>

      {/* Ubicación */}
      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold text-ink">
          Ubicación{' '}
          <span className="text-amber-deep" aria-hidden="true">
            *
          </span>
        </legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {LOCATION_OPTIONS.map((option) => {
            const checked = locationChoice === option
            return (
              <label
                key={option}
                className={`flex min-h-12 cursor-pointer items-center justify-center gap-1.5 rounded-full border px-3 py-2 text-sm font-medium transition-colors ${
                  checked
                    ? 'border-cocoa bg-cocoa text-paper shadow-xs'
                    : 'border-sand bg-cream/50 text-ink hover:border-amber/60 hover:bg-amber-soft/50'
                }`}
              >
                <input
                  type="radio"
                  name="locationChoice"
                  value={option}
                  checked={checked}
                  onChange={() => {
                    setLocationChoice(option)
                    if (option !== 'Otro') {
                      setErrors((prev) => ({ ...prev, customLocation: '' }))
                    }
                  }}
                  className="sr-only"
                />
                <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{option}</span>
              </label>
            )
          })}
        </div>

        {locationChoice === 'Otro' && (
          <div className="mt-2.5 flex flex-col gap-1.5">
            <label htmlFor={customLocFieldId} className="text-xs font-semibold text-ink-soft">
              ¿En qué país o región?{' '}
              <span className="text-amber-deep" aria-hidden="true">
                *
              </span>
            </label>
            <input
              ref={customLocationRef}
              id={customLocFieldId}
              name="customLocation"
              type="text"
              required
              maxLength={40}
              value={customLocation}
              onChange={(e) => {
                setCustomLocation(e.target.value)
                if (errors.customLocation) {
                  setErrors((prev) => ({ ...prev, customLocation: '' }))
                }
              }}
              onBlur={() => handleBlur('customLocation')}
              aria-invalid={touched.customLocation && Boolean(errors.customLocation)}
              aria-describedby={
                touched.customLocation && errors.customLocation ? customLocErrorId : undefined
              }
              placeholder="Ej. Japón, Italia, Patagonia"
              className="min-h-12 w-full rounded-2xl border border-sand bg-cream/50 px-4 py-3 text-ink placeholder:text-ink-soft/60 focus:border-amber focus:bg-paper focus:ring-4 focus:ring-amber/15 focus:outline-none"
            />
            {touched.customLocation && errors.customLocation && (
              <p
                id={customLocErrorId}
                role="status"
                className="text-xs font-medium text-red-700"
              >
                {errors.customLocation}
              </p>
            )}
          </div>
        )}
      </fieldset>

      {/* Época ideal */}
      <div className="flex flex-col gap-1.5">
        <label htmlFor={seasonFieldId} className="text-sm font-semibold text-ink">
          Época ideal <span className="font-normal text-ink-soft">(opcional)</span>
        </label>
        <input
          id={seasonFieldId}
          name="bestSeason"
          type="text"
          maxLength={50}
          enterKeyHint="next"
          value={bestSeason}
          onChange={(e) => setBestSeason(e.target.value)}
          placeholder="Ej. Primavera, Diciembre, Fin de semana largo"
          className="min-h-12 w-full rounded-2xl border border-sand bg-cream/50 px-4 py-3 text-ink placeholder:text-ink-soft/60 focus:border-amber focus:bg-paper focus:ring-4 focus:ring-amber/15 focus:outline-none"
        />
      </div>

      {/* Notas e ideas */}
      <div className="flex flex-col gap-1.5">
        <label htmlFor={notesFieldId} className="text-sm font-semibold text-ink">
          Notas e ideas{' '}
          <span className="text-amber-deep" aria-hidden="true">
            *
          </span>
        </label>
        <span id={notesHintId} className="text-xs text-ink-soft">
          Qué hacer, qué comer o cualquier detalle imperdible para recordar.
        </span>
        <textarea
          ref={notesInputRef}
          id={notesFieldId}
          name="notes"
          rows={3}
          required
          maxLength={400}
          value={notes}
          onChange={(e) => {
            setNotes(e.target.value)
            if (errors.notes) setErrors((prev) => ({ ...prev, notes: '' }))
          }}
          onBlur={() => handleBlur('notes')}
          aria-invalid={touched.notes && Boolean(errors.notes)}
          aria-describedby={
            touched.notes && errors.notes ? `${notesHintId} ${notesErrorId}` : notesHintId
          }
          placeholder="Ej. Tomar café frente al lago, probar currywurst y subir al mirador..."
          className="min-h-24 w-full resize-y rounded-2xl border border-sand bg-cream/50 px-4 py-3 text-ink placeholder:text-ink-soft/60 focus:border-amber focus:bg-paper focus:ring-4 focus:ring-amber/15 focus:outline-none"
        />
        {touched.notes && errors.notes && (
          <p id={notesErrorId} role="status" className="text-xs font-medium text-red-700">
            {errors.notes}
          </p>
        )}
      </div>

        {submitError && (
          <p
            role="alert"
            className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700"
          >
            {submitError}
          </p>
        )}

      {/* Form actions */}
      <div className="sticky bottom-0 z-10 -mx-5 flex flex-col-reverse gap-2.5 border-t border-sand bg-paper/95 px-5 py-3 backdrop-blur-sm sm:-mx-6 sm:flex-row sm:justify-end sm:px-6">
        <button
          type="button"
          onClick={onRequestClose}
          className="inline-flex min-h-12 cursor-pointer items-center justify-center rounded-full border border-sand bg-cream px-5 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-amber-soft/60"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={isSaving}
          className="inline-flex min-h-12 cursor-pointer items-center justify-center rounded-full bg-amber px-6 py-2.5 text-sm font-semibold text-cocoa-deep shadow-soft transition-colors hover:bg-amber-deep hover:text-paper disabled:cursor-not-allowed disabled:opacity-65"
        >
          {isSaving
            ? 'Guardando…'
            : editingTrip
              ? 'Guardar cambios'
              : 'Agregar al diario'}
        </button>
      </div>
    </form>
  )
}

export default function TripFormModal({ isOpen, editingTrip, onClose, onSave }) {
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

  const formKey = isOpen ? (editingTrip?.id ?? 'new-trip') : 'closed'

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
              <Compass className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="label-caps text-[10px] text-cocoa">
                {editingTrip ? 'Editar postal' : 'Nueva postal'}
              </p>
              <h1 id={titleId} className="text-lg font-bold text-ink break-words sm:text-xl">
                {editingTrip ? 'Editar destino del viaje' : 'Nuevo destino para el diario'}
              </h1>
            </div>
          </div>

          <button
            type="button"
            onClick={handleRequestClose}
            aria-label="Cerrar formulario"
            className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink-soft transition-colors hover:bg-amber-soft hover:text-cocoa"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <TripFormContent
          key={formKey}
          editingTrip={editingTrip}
          titleId={titleId}
          onRequestClose={handleRequestClose}
          onSave={onSave}
        />
      </div>
    </dialog>
  )
}
