export function onlyDigits(value, maxLength = 20) {
  return String(value || '').replace(/\D/g, '').slice(0, maxLength);
}

export function onlyPhoneDigits(value) {
  return onlyDigits(value, 10);
}

export function sanitizePersonName(value, maxLength = 120) {
  return String(value || '')
    .replace(/[^a-zA-Z\s.]/g, '')
    .replace(/\s{2,}/g, ' ')
    .slice(0, maxLength);
}

export function sanitizeOrgName(value, maxLength = 150) {
  return String(value || '')
    .replace(/[^a-zA-Z0-9\s.&,-]/g, '')
    .slice(0, maxLength);
}

export function sanitizeAlnumUpper(value, maxLength = 20) {
  return String(value || '')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase()
    .slice(0, maxLength);
}

export function sanitizeEmailInput(value, maxLength = 150) {
  return String(value || '')
    .replace(/[^a-zA-Z0-9._%+\-@]/g, '')
    .toLowerCase()
    .slice(0, maxLength);
}

export const STRICT_EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,6}$/;
export const PHONE_10_REGEX = /^[0-9]{10}$/;
export const STAFF_NAME_REGEX = /^[a-zA-Z\s.]{2,120}$/;
