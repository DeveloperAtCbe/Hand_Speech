"""
Text Normalizer
Cleans and standardizes text for processing
"""

import re
import logging

logger = logging.getLogger(__name__)

class TextNormalizer:
    """Normalizes text for consistent processing"""
    
    # Common contractions to expand
    CONTRACTIONS = {
        "i'm": "i am",
        "i've": "i have",
        "i'll": "i will",
        "i'd": "i would",
        "you're": "you are",
        "you've": "you have",
        "you'll": "you will",
        "you'd": "you would",
        "he's": "he is",
        "she's": "she is",
        "it's": "it is",
        "we're": "we are",
        "we've": "we have",
        "we'll": "we will",
        "we'd": "we would",
        "they're": "they are",
        "they've": "they have",
        "they'll": "they will",
        "they'd": "they would",
        "can't": "cannot",
        "won't": "will not",
        "don't": "do not",
        "doesn't": "does not",
        "didn't": "did not",
        "isn't": "is not",
        "aren't": "are not",
        "wasn't": "was not",
        "weren't": "were not",
        "hasn't": "has not",
        "haven't": "have not",
        "hadn't": "had not",
        "let's": "let us",
        "that's": "that is",
        "what's": "what is",
        "where's": "where is",
        "who's": "who is",
        "how's": "how is"
    }
    
    def normalize(self, text: str) -> str:
        """
        Normalize text
        
        Args:
            text: Input text
            
        Returns:
            Normalized text
        """
        if not text:
            return ""
        
        # Convert to lowercase
        text = text.lower()
        
        # Expand contractions
        for contraction, expansion in self.CONTRACTIONS.items():
            text = re.sub(r'\b' + contraction + r'\b', expansion, text)
        
        # Remove extra whitespace
        text = ' '.join(text.split())
        
        # Remove punctuation except sentence-ending marks
        # Keep periods, question marks, exclamation marks for sentence boundaries
        text = re.sub(r'[^\w\s.!?]', '', text)
        
        logger.debug(f"Normalized: '{text}'")
        
        return text.strip()
    
    def split_sentences(self, text: str) -> list:
        """
        Split text into sentences
        
        Args:
            text: Input text
            
        Returns:
            List of sentences
        """
        # Split on sentence-ending punctuation
        sentences = re.split(r'[.!?]+', text)
        
        # Clean and filter empty sentences
        sentences = [s.strip() for s in sentences if s.strip()]
        
        return sentences


# Global instance
normalizer = TextNormalizer()
