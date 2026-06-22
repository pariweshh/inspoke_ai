/**
 * Typed domain errors mapped to HTTP status codes in the route handlers.
 * Keeping these distinct from generic Errors lets routes return precise,
 * user-safe statuses (404 / 409 / 422) without leaking internal detail.
 */

/** A row was not found within the caller's org (or does not exist). → 404 */
export class NotFoundError extends Error {
  constructor(message = 'Not found') {
    super(message)
    this.name = 'NotFoundError'
  }
}

/**
 * A referenced row (e.g. a unit's property_id) does not belong to the caller's
 * organization. Server-side org-scope check failed — never trust client refs. → 422
 */
export class OrgScopeError extends Error {
  constructor(message = 'Referenced record is not in your organization') {
    super(message)
    this.name = 'OrgScopeError'
  }
}

/** A uniqueness constraint was violated (e.g. duplicate unit label). → 409 */
export class ConflictError extends Error {
  constructor(message = 'That record already exists') {
    super(message)
    this.name = 'ConflictError'
  }
}
