import type { PasswordPolicy } from '@/api/auth'
import { t } from '@/i18n'

/** Why the chosen password is not acceptable yet, or an empty string once it is. */
export const problem = (password: string, repeat: string, p?: PasswordPolicy): string => {
  if (!password) return ' '
  if (p) {
    if (password.length < p.min_length) return t('The password does not meet the password policy')
    if (p.max_length > 0 && password.length > p.max_length) return t('The password does not meet the password policy')
    if (p.require_uppercase && !/[A-Z]/.test(password)) return t('The password does not meet the password policy')
    if (p.require_lowercase && !/[a-z]/.test(password)) return t('The password does not meet the password policy')
    if (p.require_number && !/\d/.test(password)) return t('The password does not meet the password policy')
    if (p.require_special && !/[^A-Za-z0-9]/.test(password)) return t('The password does not meet the password policy')
  }
  return password === repeat ? '' : t('The passwords are different')
}
