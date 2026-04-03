const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const MAX_NAME_LENGTH = 120;

/**
 * Validates optional profile fields for PUT /users/me.
 * @returns {{ valid: boolean, errors: string[], patch: { name?: string, email?: string, password?: string } }}
 */
function validateProfileUpdate(body) {
  const errors = [];
  const patch = {};

  if (body == null || typeof body !== "object") {
    return { valid: false, errors: ["Invalid body"], patch: {} };
  }

  if (Object.prototype.hasOwnProperty.call(body, "name")) {
    const raw = body.name;
    if (raw === null || raw === undefined) {
      patch.name = "";
    } else if (typeof raw !== "string") {
      errors.push("Name must be a string");
    } else {
      const trimmed = raw.trim();
      if (trimmed.length > MAX_NAME_LENGTH) {
        errors.push(`Name must be at most ${MAX_NAME_LENGTH} characters`);
      } else {
        patch.name = trimmed;
      }
    }
  }

  if (Object.prototype.hasOwnProperty.call(body, "email")) {
    const raw = body.email;
    if (raw === null || raw === undefined || String(raw).trim() === "") {
      errors.push("Email cannot be empty");
    } else {
      const email = String(raw).trim().toLowerCase();
      if (!EMAIL_REGEX.test(email)) {
        errors.push("Invalid email format");
      } else {
        patch.email = email;
      }
    }
  }

  if (Object.prototype.hasOwnProperty.call(body, "password")) {
    const raw = body.password;
    if (raw === null || raw === undefined || String(raw) === "") {
      errors.push("Password cannot be empty when provided");
    } else {
      const password = String(raw);
      if (password.length < 6) {
        errors.push("Password must be at least 6 characters");
      } else {
        patch.password = password;
      }
    }
  }

  if (errors.length > 0) {
    return { valid: false, errors, patch: {} };
  }

  return { valid: true, errors: [], patch };
}

module.exports = {
  validateProfileUpdate,
};
