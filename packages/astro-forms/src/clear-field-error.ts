/**
 * Clear field error message.
 * @param event The event that triggered the error clearing.
 */
export function clearFieldError(event: Event) {
  const target = event.target;
  if (!(target instanceof HTMLElement) || target.getAttribute('aria-invalid') !== 'true') return;

  target.removeAttribute('aria-invalid');

  const inputGroup = target.closest('.form-input-group');
  const alert = inputGroup?.querySelector<HTMLElement>('[role="alert"]');
  if (!alert) return;

  alert.hidden = true;

  if (alert.id) {
    const remainingIds = (target.getAttribute('aria-describedby') || '')
      .split(/\s+/)
      .filter((id) => id && id !== alert.id);

    if (remainingIds.length > 0) {
      target.setAttribute('aria-describedby', remainingIds.join(' '));
    } else {
      target.removeAttribute('aria-describedby');
    }
  }
}
