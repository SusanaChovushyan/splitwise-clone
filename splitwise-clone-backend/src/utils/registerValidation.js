/**
 * Validates registration input before hashing / DB writes.
 * @returns {{ valid: boolean, errors: string[], email?: string, password?: string }}
 */
function validateRegisterInput(body) {
  const errors = [];

  const emailRaw = body?.email;
  const passwordRaw = body?.password;

  if (emailRaw === undefined || emailRaw === null || String(emailRaw).trim() === "") {
    errors.push("Email is required");
  }

  if (passwordRaw === undefined || passwordRaw === null || String(passwordRaw) === "") {
    errors.push("Password is required");
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  const email = String(emailRaw).trim().toLowerCase();
  const password = String(passwordRaw);

  // Simple, practical email check (not full RFC 5322).
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    errors.push("Invalid email format");
  }

  if (password.length < 6) {
    errors.push("Password must be at least 6 characters");
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  return { valid: true, errors: [], email, password };
}

module.exports = {
  validateRegisterInput,
};
