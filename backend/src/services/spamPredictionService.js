const SPAM_API_URL = process.env.SPAM_API_URL || 'http://127.0.0.1:6060';

/**
 * Spam Prediction Service
 * Calls external ML API for spam detection
 */
class SpamPredictionService {
    constructor() {
        this.baseUrl = SPAM_API_URL;
    }

    /**
     * Predict single comment
     * @param {string} text - Comment text to analyze
     * @returns {Object} Prediction result with isSpam, confidence (0-100), label, etc.
     */
    async predictSingle(text) {
        const response = await fetch(`${this.baseUrl}/api/v1/predict`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ comment: text })
        });

        if (!response.ok) {
            const errorData = await response.text();
            throw new Error(`Spam API error (${response.status}): ${errorData}`);
        }

        const data = await response.json();

        return {
            isSpam: data.is_spam,
            label: data.label,
            probability: data.probability,
            confidence: Math.round(data.probability * 100), // Convert 0-1 to 0-100
            cleanedText: data.cleaned_text,
            threshold: data.threshold,
            processingTime: data.processing_time_seconds
        };
    }

    /**
     * Predict batch of comments
     * @param {string[]} texts - Array of comment texts
     * @returns {Object} Batch prediction results with stats
     */
    async predictBatch(texts) {
        // console.log(texts);
        if (!texts || texts.length === 0) {
            return {
                results: [],
                batchStats: { total: 0, spamCount: 0, spamPercentage: 0 },
                processingTime: 0,
                batchSize: 0
            };
        }

        const response = await fetch(`${this.baseUrl}/api/v1/predict/batch`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ comments: texts })
        });

        if (!response.ok) {
            const errorData = await response.text();
            throw new Error(`Spam API batch error (${response.status}): ${errorData}`);
        }

        const data = await response.json();

        return {
            results: data.results.map(r => ({
                text: r.text,
                cleanedText: r.cleaned_text,
                isSpam: r.is_spam,
                label: r.label,
                probability: r.probability,
                confidence: Math.round(r.probability * 100), // Convert 0-1 to 0-100
                threshold: r.threshold
            })),
            batchStats: {
                total: data.batch_stats.total,
                spamCount: data.batch_stats.spam_count,
                spamPercentage: data.batch_stats.spam_percentage
            },
            processingTime: data.processing_time_seconds,
            batchSize: data.batch_size
        };
    }

    /**
     * Predict batch with chunking — processes large arrays in smaller chunks
     * @param {string[]} texts - Array of comment texts
     * @param {number} chunkSize - Number of comments per API call (default: 50)
     * @param {Function} onChunkComplete - Callback after each chunk is processed
     * @returns {Object} Aggregated batch prediction results
     */
    async predictBatchChunked(texts, chunkSize = 50, onChunkComplete = null) {
        if (!texts || texts.length === 0) {
            return {
                results: [],
                batchStats: { total: 0, spamCount: 0, spamPercentage: 0 }
            };
        }

        // Filter out empty/null texts
        const validTexts = texts.filter(t => t && t.trim().length > 0);
        if (validTexts.length === 0) {
            return {
                results: [],
                batchStats: { total: 0, spamCount: 0, spamPercentage: 0 }
            };
        }

        const allResults = [];
        let totalSpamCount = 0;
        const totalChunks = Math.ceil(validTexts.length / chunkSize);

        for (let i = 0; i < validTexts.length; i += chunkSize) {
            const chunk = validTexts.slice(i, i + chunkSize);
            const chunkIndex = Math.floor(i / chunkSize) + 1;

            const batchResult = await this.predictBatch(chunk);

            allResults.push(...batchResult.results);
            totalSpamCount += batchResult.batchStats.spamCount;

            // Notify caller about progress
            if (onChunkComplete) {
                onChunkComplete({
                    chunkIndex,
                    totalChunks,
                    processedSoFar: allResults.length,
                    totalComments: validTexts.length,
                    chunkResults: batchResult.results,
                    chunkSpamCount: batchResult.batchStats.spamCount
                });
            }
        }

        return {
            results: allResults,
            batchStats: {
                total: validTexts.length,
                spamCount: totalSpamCount,
                spamPercentage: validTexts.length > 0
                    ? Math.round((totalSpamCount / validTexts.length) * 10000) / 100
                    : 0
            }
        };
    }
}

module.exports = new SpamPredictionService();
