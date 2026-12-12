import { AppError } from '../utils/AppError.js';

/**
 * Validate req.body, req.query, or req.params against a Zod schema.
 */
export function validate(schema, source = 'body') {
  return (req, _res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.') || source,
        message: issue.message,
      }));
      return next(new AppError('Validation failed. Please check your input.', 400, details));
    }

    if (source === 'body') {
      req.body = result.data;
    } else if (source === 'query') {
      req.validatedQuery = result.data;
    } else if (source === 'params') {
      req.params = result.data;
    }
    return next();
  };
}
