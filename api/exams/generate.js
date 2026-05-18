const { withErrors, handleGenerateExam } = require("../_core");

module.exports = (req, res) => withErrors(req, res, handleGenerateExam);
