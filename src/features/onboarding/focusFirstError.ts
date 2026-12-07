import { PROFILE_FIELD_ORDER, type ProfileFormErrors } from '../../lib/profileForm'

/** エラーのある最初の入力欄へ移動する */
export function focusFirstError(errors: ProfileFormErrors) {
  const first = PROFILE_FIELD_ORDER.find((field) => errors[field])
  if (!first) return
  const element = document.getElementById(first)
  element?.focus({ preventScroll: true })
  element?.closest('.field')?.scrollIntoView({ block: 'center', behavior: 'smooth' })
}
