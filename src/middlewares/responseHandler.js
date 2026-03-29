module.exports = (req, res, next) => {
    res.success = (data = null, message = 'success', statuscode = 200) => {
        res.status(statuscode).json({
            status: 'success',
            message,
            data
        });
    }
    
    res.error = (message = 'error', statuscode = 500, errors = null) => {
        res.status(statuscode).json({
            status: 'error',
            message,
            errors
        });
    }

    next();
}