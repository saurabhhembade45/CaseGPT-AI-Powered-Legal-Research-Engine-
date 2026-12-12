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

    return res.status(statusCode).json({
        success: false,
        message
    });
};

export default errorHandler;