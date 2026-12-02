const academicSignals = /\b(?:algebra|biology|calculus|chemistry|class|equation|essay|experiment|formula|geometry|grammar|history|homework|lab|literature|math|physics|problem|proof|school|science|study|theorem|translate|assignment|calculate|factor|fraction|solve)\b|[0-9]+\s*[+\-*/=]\s*[0-9]+/i;

const rudePatterns = [
  /\b(?:fuck|shit|bitch|asshole|bastard|idiot|moron|loser|stupid|dumb)\b/i,
  /\bshut\s+up\b/i,
  /\bgo\s+to\s+hell\b/i
];

const offTopicPatterns = [
  /\b(?:tell|give|write|make|show)\s+me\s+(?:a\s+)?(?:joke|story|song|poem|roast)\b/i,
  /\b(?:weather|sports?|scores?|movie|movies|celebrity|video\s+game|roblox|minecraft|dating|recipe|cooking|bitcoin|stocks?)\b/i,
  /\b(?:what(?:'s|\s+is)\s+the\s+time|who\s+(?:is|won)|how\s+do\s+i\s+hack)\b/i
];

function screenRequest(message) {
  const text = String(message || '').trim();
  if (!text) return null;

  if (rudePatterns.some(pattern => pattern.test(text))) {
    return {
      type: 'rude',
      message: 'I’m here to help with schoolwork. Please ask your question respectfully, and I’ll explain it step by step.'
    };
  }

  if (!academicSignals.test(text) && offTopicPatterns.some(pattern => pattern.test(text))) {
    return {
      type: 'off_topic',
      message: 'That does not look like a homework question I can help with. Please send a school problem or ask about a class topic.'
    };
  }

  return null;
}

module.exports = { screenRequest };
