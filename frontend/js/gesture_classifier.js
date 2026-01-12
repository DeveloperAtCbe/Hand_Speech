/**
 * Gesture Classifier (Phase 3)
 * Classifies hand landmarks into ASL alphabet letters
 */

class GestureClassifier {
    constructor() {
        this.lastRecognizedLetter = null;
        this.recognitionConfidence = 0;
        this.minConfidence = 0.7;
        this.frameBuffer = [];
        this.bufferSize = 5; // Require 5 consistent frames

        console.log('GestureClassifier initialized');
    }

    /**
     * Classify hand landmarks into a letter
     * @param {Array} landmarks - 21 hand landmarks from MediaPipe
     * @returns {string|null} - Recognized letter or null
     */
    classify(landmarks) {
        if (!landmarks || landmarks.length !== 21) {
            return null;
        }

        // Extract features from landmarks
        const features = this.extractFeatures(landmarks);

        // Try to recognize letter
        let recognizedLetter = null;

        // Check each letter (starting with easier ones)
        if (this.isLetterA(features)) recognizedLetter = 'A';
        else if (this.isLetterB(features)) recognizedLetter = 'B';
        else if (this.isLetterC(features)) recognizedLetter = 'C';
        else if (this.isLetterD(features)) recognizedLetter = 'D';
        else if (this.isLetterE(features)) recognizedLetter = 'E';
        else if (this.isLetterF(features)) recognizedLetter = 'F';
        else if (this.isLetterL(features)) recognizedLetter = 'L';
        else if (this.isLetterO(features)) recognizedLetter = 'O';
        else if (this.isLetterY(features)) recognizedLetter = 'Y';

        // Add to buffer for stability
        this.frameBuffer.push(recognizedLetter);
        if (this.frameBuffer.length > this.bufferSize) {
            this.frameBuffer.shift();
        }

        // Return most common letter in buffer
        return this.getMostCommonLetter();
    }

    /**
     * Extract features from hand landmarks
     */
    extractFeatures(landmarks) {
        return {
            thumbExtended: this.isFingerExtended(landmarks, 'thumb'),
            indexExtended: this.isFingerExtended(landmarks, 'index'),
            middleExtended: this.isFingerExtended(landmarks, 'middle'),
            ringExtended: this.isFingerExtended(landmarks, 'ring'),
            pinkyExtended: this.isFingerExtended(landmarks, 'pinky'),

            // Additional features
            thumbUp: this.isThumbUp(landmarks),
            pinkyUp: this.isPinkyUp(landmarks),
            fistClosed: this.isFistClosed(landmarks),
            handOpen: this.isHandOpen(landmarks),
        };
    }

    /**
     * Check if a finger is extended
     */
    isFingerExtended(landmarks, finger) {
        const fingerTips = {
            thumb: 4,
            index: 8,
            middle: 12,
            ring: 16,
            pinky: 20
        };

        const fingerBases = {
            thumb: 2,
            index: 5,
            middle: 9,
            ring: 13,
            pinky: 17
        };

        const tip = landmarks[fingerTips[finger]];
        const base = landmarks[fingerBases[finger]];

        // More lenient threshold for better recognition
        return tip.y < base.y - 0.03;
    }

    isThumbUp(landmarks) {
        return landmarks[4].y < landmarks[2].y - 0.1;
    }

    isPinkyUp(landmarks) {
        return landmarks[20].y < landmarks[17].y - 0.1;
    }

    isFistClosed(landmarks) {
        // All fingertips close to palm
        const palm = landmarks[0];
        let allClose = true;

        [8, 12, 16, 20].forEach(tipIndex => {
            const tip = landmarks[tipIndex];
            const distance = Math.sqrt(
                Math.pow(tip.x - palm.x, 2) +
                Math.pow(tip.y - palm.y, 2)
            );
            if (distance > 0.15) allClose = false;
        });

        return allClose;
    }

    isHandOpen(landmarks) {
        return !this.isFistClosed(landmarks);
    }

    /**
     * Letter recognition methods
     */

    isLetterA(features) {
        // Fist with thumb sticking out to the side (not up)
        return features.fistClosed && !features.thumbUp;
    }

    isLetterB(features) {
        // All four fingers extended, thumb tucked
        return features.indexExtended &&
            features.middleExtended &&
            features.ringExtended &&
            features.pinkyExtended &&
            !features.thumbUp;
    }

    isLetterC(features) {
        // Curved hand - all fingers slightly curled (not fully closed)
        // Simplified: hand not fully closed, no fingers clearly extended
        return !features.fistClosed &&
            !features.indexExtended &&
            !features.middleExtended;
    }

    isLetterD(features) {
        // Index finger up, others closed
        return features.indexExtended &&
            !features.middleExtended &&
            !features.ringExtended &&
            !features.pinkyExtended;
    }

    isLetterE(features) {
        // Tight fist, all fingers curled down (thumb tucked in)
        // Different from A: thumb is more tucked in
        return features.fistClosed && !features.thumbExtended;
    }

    isLetterF(features) {
        // OK sign: index and thumb touching, other three fingers up
        return !features.indexExtended &&
            features.middleExtended &&
            features.ringExtended &&
            features.pinkyExtended;
    }

    isLetterL(features) {
        // L-shape: index and thumb extended at 90 degrees
        return features.indexExtended &&
            features.thumbExtended &&
            !features.middleExtended &&
            !features.ringExtended &&
            !features.pinkyExtended;
    }

    isLetterO(features) {
        // Circle with all fingers - similar to C but more closed
        // For simplicity, treat as fist for now
        return features.fistClosed;
    }

    isLetterY(features) {
        // "Hang loose" sign: thumb and pinky extended
        return features.thumbExtended &&
            features.pinkyExtended &&
            !features.indexExtended &&
            !features.middleExtended &&
            !features.ringExtended;
    }

    /**
     * Get most common letter from buffer
     */
    getMostCommonLetter() {
        if (this.frameBuffer.length === 0) return null;

        const counts = {};
        this.frameBuffer.forEach(letter => {
            if (letter) {
                counts[letter] = (counts[letter] || 0) + 1;
            }
        });

        let maxCount = 0;
        let mostCommon = null;

        for (const [letter, count] of Object.entries(counts)) {
            if (count > maxCount && count >= this.bufferSize * 0.6) { // 60% threshold
                maxCount = count;
                mostCommon = letter;
            }
        }

        return mostCommon;
    }

    /**
     * Reset buffer
     */
    reset() {
        this.frameBuffer = [];
        this.lastRecognizedLetter = null;
    }
}

// Global gesture classifier instance
window.gestureClassifier = new GestureClassifier();
