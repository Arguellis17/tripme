let supportsDisplayTransition

function canTransitionDisplay() {
  if (supportsDisplayTransition !== undefined) return supportsDisplayTransition
  if (
    typeof window === 'undefined' ||
    !window.CSS?.supports?.('transition-behavior', 'allow-discrete') ||
    !document.body
  ) {
    return false
  }
  const probe = document.createElement('div')
  probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;'
  document.body.appendChild(probe)
  void getComputedStyle(probe).display
  probe.style.display = 'none'
  supportsDisplayTransition = getComputedStyle(probe).display === 'block'
  probe.remove()
  return supportsDisplayTransition
}

function supportsTopLayerExit() {
  return (
    typeof window !== 'undefined' &&
    Boolean(window.CSS?.supports?.('overlay', 'auto')) &&
    canTransitionDisplay()
  )
}

/**
 * Cierra un `<dialog>` nativo respetando la transición de salida incluso en
 * navegadores sin soporte completo de `overlay` o `transition-behavior: allow-discrete`.
 * @param {HTMLDialogElement|null} dialog
 * @param {() => void} [onAfterClose]
 */
export async function closeTopLayerDialog(dialog, onAfterClose) {
  if (!dialog || !dialog.open) {
    onAfterClose?.()
    return
  }

  if (!supportsTopLayerExit()) {
    dialog.setAttribute('data-closing', '')
    const animations = dialog.getAnimations({ subtree: true })
    if (animations.length > 0) {
      await Promise.race([
        Promise.allSettled(animations.map((a) => a.finished)),
        new Promise((resolve) => setTimeout(resolve, 600)),
      ])
    }
    if (dialog.hasAttribute('data-closing')) {
      dialog.removeAttribute('data-closing')
    }
  }

  if (dialog.open) {
    dialog.close()
  }
  onAfterClose?.()
}
