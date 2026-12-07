import { ApiError } from '../errors/ApiError.js';

export const validate = (schema, source = 'body') => {
    return (req, res, next) => {
        const result = schema.safeParse(req[source]);

        if (!result.success) {
            const message = result.error.issues.map((issue) => issue.message).join('; ');

            return next(ApiError.badRequest(message));
        }

        req.validated ??= {};
        req.validated[source] = result.data;

        return next();
    };
};
