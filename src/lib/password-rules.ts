export const PASSWORD_MIN_LENGTH = 12;

export function passwordHasMinLength(password: string) {
  return password.length >= PASSWORD_MIN_LENGTH;
}

export function passwordHasMix(password: string) {
  return (
    /[A-Za-z]/.test(password) &&
    /[0-9]/.test(password) &&
    /[^A-Za-z0-9]/.test(password)
  );
}

export function isStrongPassword(password: string) {
  return passwordHasMinLength(password) && passwordHasMix(password);
}

export function getPasswordStrengthError(password: string) {
  if (!passwordHasMinLength(password)) {
    return `Password must be at least ${PASSWORD_MIN_LENGTH} characters`;
  }
  if (!passwordHasMix(password)) {
    return "Password must include letters, numbers & symbols";
  }
  return null;
}
