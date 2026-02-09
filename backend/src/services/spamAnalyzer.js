// Gambling/Spam keywords patterns
const SPAM_KEYWORDS = [
    // Gambling
    'slot', 'casino', 'betting', 'jackpot', 'poker', 'gambling', 'roulette',
    'blackjack', 'spin', 'bet', 'wager', 'odds', 'parlays', 'bookie',

    // Money promises
    'win big', 'free money', 'easy money', 'double your money', 'get rich',
    'guaranteed win', 'no risk', 'risk-free', '100% win', 'instant cash',
    'make money fast', 'passive income', 'financial freedom',

    // Urgency/Scam tactics
    'limited time', 'act now', 'exclusive offer', 'dont miss', 'hurry',
    'only today', 'expires soon', 'last chance', 'claim now',

    // Links/Contact
    'link in bio', 'dm me', 'check bio', 'click here', 'tap link',
    'whatsapp', 'telegram', 'contact me',

    // Crypto scams
    'crypto', 'bitcoin', 'eth', 'nft', 'airdrop', 'token sale',

    // Bonus offers
    'free bonus', 'free spins', 'no deposit', 'welcome bonus', 'promo code',
    'bonus code', 'cashback', 'deposit bonus'
];

// Weighted keywords (higher confidence)
const HIGH_CONFIDENCE_PATTERNS = [
    /\b(slot|casino|jackpot|betting)\b/i,
    /\b(guaranteed\s+win|100%\s+win|no\s+risk)\b/i,
    /\b(free\s+money|easy\s+money|get\s+rich\s+quick)\b/i,
    /(link\s+in\s+bio|dm\s+me|check\s+(my\s+)?bio)/i,
    /\b(free\s+spins?|no\s+deposit)\b/i
];

// Emoji patterns common in spam
const SPAM_EMOJIS = ['💰', '💵', '💎', '🎰', '🎲', '🔥', '💯', '🤑'];

/**
 * Analyze text for spam/gambling content
 * @param {string} text - The comment text to analyze
 * @returns {Object} Analysis result with confidence and keywords
 */
const analyzeText = (text) => {
    if (!text || typeof text !== 'string') {
        return { isSpam: false, confidence: 0, keywords: [] };
    }

    const lowerText = text.toLowerCase();
    const foundKeywords = [];
    let score = 0;

    // Check for spam keywords
    SPAM_KEYWORDS.forEach(keyword => {
        if (lowerText.includes(keyword.toLowerCase())) {
            foundKeywords.push(keyword);
            score += 10;
        }
    });

    // Check high confidence patterns (weighted more)
    HIGH_CONFIDENCE_PATTERNS.forEach(pattern => {
        if (pattern.test(text)) {
            score += 20;
        }
    });

    // Check for spam emojis
    let emojiCount = 0;
    SPAM_EMOJIS.forEach(emoji => {
        const matches = text.split(emoji).length - 1;
        emojiCount += matches;
    });
    score += emojiCount * 5;

    // Check for excessive caps (shouting)
    const capsRatio = (text.match(/[A-Z]/g) || []).length / text.length;
    if (capsRatio > 0.5 && text.length > 10) {
        score += 15;
    }

    // Check for URLs
    const urlPattern = /(https?:\/\/|www\.)/gi;
    if (urlPattern.test(text)) {
        score += 10;
    }

    // Normalize score to 0-100
    const confidence = Math.min(Math.round(score), 100);
    const isSpam = confidence >= 50;

    return {
        isSpam,
        confidence,
        keywords: [...new Set(foundKeywords)], // Remove duplicates
        analysis: {
            keywordMatches: foundKeywords.length,
            emojiCount,
            capsRatio: capsRatio.toFixed(2),
            hasUrls: urlPattern.test(text)
        }
    };
};

/**
 * Batch analyze multiple comments
 * @param {Array} comments - Array of comment objects with text property
 * @returns {Array} Array of analysis results
 */
const batchAnalyze = (comments) => {
    return comments.map(comment => ({
        ...comment,
        ...analyzeText(comment.text || comment.commentText)
    }));
};

module.exports = {
    analyzeText,
    batchAnalyze,
    SPAM_KEYWORDS
};
