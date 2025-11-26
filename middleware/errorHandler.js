// middleware/errorHandler.js
function notFound(req, res, next) {
const err = new Error(`Not Found - ${req.originalUrl}`);
res.status(404);
next(err);
}


function errorHandler(err, req, res, next) {
const status = res.statusCode === 200 ? 500 : res.statusCode;
res.status(status);
res.json({
message: err.message,
// only send stack in development
stack: process.env.NODE_ENV === 'production' ? undefined : err.stack,
});
}


module.exports = { notFound, errorHandler };