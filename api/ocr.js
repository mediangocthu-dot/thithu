const { withErrors, handleOcr } = require("./_core");

module.exports = (req, res) => withErrors(req, res, handleOcr);
