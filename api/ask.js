const { askOpenAI, checkAttempt } = require('../lib/openai');
const { screenRequest } = require('../lib/request-policy');
const { KeygenError } = require('../server/getKey');

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Please use POST for homework questions.' });
  try {
    const { mode, message, subject, simpler, focusStep, focusNote, question, attempt, expectedStep } = req.body || {};
    if (mode === 'checkAttempt') {
      if (!question?.trim() || !attempt?.trim() || !expectedStep?.trim()) {
        return res.status(400).json({ error: 'Please enter an attempt before checking it.' });
      }
      const result = await checkAttempt(question.trim(), subject || 'General', attempt.trim(), expectedStep.trim());
      return res.status(200).json(result);
    }
    if (!message?.trim()) return res.status(400).json({ error: 'Please enter a homework question.' });
    const refusal = screenRequest(message);
    if (refusal) return res.status(200).json({ answer: refusal.message, refused: true, refusalType: refusal.type });
    const answer = await askOpenAI(
      message.trim(),
      subject || 'General',
      Boolean(simpler),
      typeof focusStep === 'string' ? focusStep.trim() : '',
      typeof focusNote === 'string' ? focusNote.trim() : ''
    );
    return res.status(200).json({ answer });
  } catch (error) {
    if (error instanceof KeygenError) return res.status(error.status).json({ error: error.message });
    return res.status(500).json({ error: 'I could not answer right now. Please check your key and internet connection, then try again.' });
  }
};
