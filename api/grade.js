const { withErrors, handleGrade } = require("./_core");

module.exports = (req, res) => withErrors(req, res, handleGrade);
