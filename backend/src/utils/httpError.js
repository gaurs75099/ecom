export class HttpError extends Error {
  constructor(status, code, { params = {}, fieldErrors = {}, extra = {} } = {}) {
    super(code);
    this.status = status;
    this.code = code;
    this.params = params;
    this.fieldErrors = fieldErrors;
    this.extra = extra;
  }
}
