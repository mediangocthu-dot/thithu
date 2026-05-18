const { withErrors, handleCredits } = require("../_core");

module.exports = (req, res) => withErrors(req, res, handleCredits);
