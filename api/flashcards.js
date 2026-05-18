const { withErrors, handleFlashcards } = require("./_core");

module.exports = (req, res) => withErrors(req, res, handleFlashcards);
