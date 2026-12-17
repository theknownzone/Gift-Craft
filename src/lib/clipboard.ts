// Older WebViews may only support a selection-based copy.
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const focus = document.activeElement
    const field = document.createElement('textarea')
    field.value = text
    field.readOnly = true
    field.style.cssText = 'position:fixed;left:0;top:0;opacity:0;pointer-events:none'
    try {
      document.body.appendChild(field)
      field.focus({ preventScroll: true })
      field.select()
      return document.execCommand('copy')
    } catch {
      return false
    } finally {
      field.remove()
      if (focus instanceof HTMLElement) focus.focus({ preventScroll: true })
    }
  }
}
