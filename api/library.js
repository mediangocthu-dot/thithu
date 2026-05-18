const { withErrors, handleLibrary } = require("./_core");

module.exports = (req, res) => withErrors(req, res, handleLibrary);
