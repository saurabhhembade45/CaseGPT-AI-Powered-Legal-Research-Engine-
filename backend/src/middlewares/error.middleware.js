const errorHandler = (err, req, res, next) => {
    if (res.headersSent) {
        return next(err);
    }

    const statusCode = err.isOperational
        ? err.statusCode
        : 500;

    const message = err.isOperational
        ? err.message
        : "Internal Server Error";

    if (!err.isOperational) {
        console.error(err);
    }

    if (err.usage) {
        res.set("Retry-After", String(err.retryAfter)).set("Cache-Control", "no-store");
        return res.status(429).json({
            success: false, code: "USAGE_LIMIT", message, usage: err.usage
        });
    }

    return res.status(statusCode).json({
        success: false,
        message
    });
};

export default errorHandler;