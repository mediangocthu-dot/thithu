const { withErrors, handleAnalyzeTypes } = require("../_core");

module.exports = (req, res) => withErrors(req, res, handleAnalyzeTypes);
