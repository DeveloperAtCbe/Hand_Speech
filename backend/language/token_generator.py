"""
Token Generator
Generates sign language tokens from text
Implements hybrid strategy: phrases + alphabet fallback
"""

import json
import os
import logging
from typing import List, Dict
from language.text_normalizer import normalizer
from language.phrase_matcher import phrase_matcher

logger = logging.getLogger(__name__)

class TokenGenerator:
    """Generates sign language tokens from text"""
    
    def __init__(self, schema_path: str = None):
        """
        Initialize token generator
        
        Args:
            schema_path: Path to sign_schema.json
        """
        if schema_path is None:
            base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
            schema_path = os.path.join(base_dir, 'avatar', 'sign_schema.json')
        
        self.schema_path = schema_path
        self.load_schema()
    
    def load_schema(self):
        """Load sign schema"""
        try:
            with open(self.schema_path, 'r') as f:
                self.schema = json.load(f)
            logger.info("Token generator schema loaded")
        except Exception as e:
            logger.error(f"Failed to load schema: {e}")
            self.schema = {}
    
    def generate_tokens(self, text: str) -> List[Dict]:
        """
        Generate sign language tokens from text
        
        Strategy:
        1. Normalize text
        2. Match known phrases
        3. For unmatched words, spell letter-by-letter
        4. Add pauses between words
        
        Args:
            text: Input text
            
        Returns:
            List of token dictionaries
        """
        if not text:
            return []
        
        # Normalize text
        normalized = normalizer.normalize(text)
        logger.info(f"Generating tokens for: '{normalized}'")
        
        tokens = []
        
        # Match phrases
        phrase_matches = phrase_matcher.match_phrases_in_text(normalized)
        unmatched_words = phrase_matcher.get_unmatched_words(normalized, phrase_matches)
        
        # Build token list
        words = normalized.split()
        word_index = 0
        
        for i, word in enumerate(words):
            # Check if this word is part of a phrase
            in_phrase = False
            is_phrase_start = False
            is_phrase_end = False
            
            for match in phrase_matches:
                if match['start_word'] <= i < match['end_word']:
                    in_phrase = True
                    if i == match['start_word']:
                        is_phrase_start = True
                        # Add phrase token only at the start
                        tokens.append({
                            'type': 'PHRASE',
                            'value': match['phrase'],
                            'phrase_id': match['phrase_data']['phrase_id'],
                            'duration': match['phrase_data']['duration']
                        })
                    if i == match['end_word'] - 1:
                        is_phrase_end = True
                    break
            
            if not in_phrase:
                # Spell word letter by letter
                tokens.extend(self._spell_word(word))
            
            # Add pause between words (except last word)
            # BUT: Don't add pause if we're inside a phrase (not at the end)
            if i < len(words) - 1:
                # Only add pause if:
                # 1. Not in a phrase, OR
                # 2. At the end of a phrase
                if not in_phrase or is_phrase_end:
                    tokens.append({
                        'type': 'PAUSE',
                        'value': 'pause',
                        'duration': 0.5
                    })
        
        logger.info(f"Generated {len(tokens)} tokens")
        return tokens
    
    def _spell_word(self, word: str) -> List[Dict]:
        """
        Spell a word letter by letter
        
        Args:
            word: Word to spell
            
        Returns:
            List of letter tokens
        """
        tokens = []
        alphabet = self.schema.get('alphabet', {})
        numbers = self.schema.get('numbers', {})
        
        for char in word:
            if char.isalpha():
                char_lower = char.lower()
                if char_lower in alphabet:
                    tokens.append({
                        'type': 'ALPHABET',
                        'value': char_lower,
                        'image': alphabet[char_lower]['image'],
                        'duration': alphabet[char_lower].get('duration', 0.8)
                    })
            elif char.isdigit():
                if char in numbers:
                    tokens.append({
                        'type': 'NUMBER',
                        'value': char,
                        'image': numbers[char]['image'],
                        'duration': numbers[char].get('duration', 0.8)
                    })
            # Skip other characters (punctuation, etc.)
        
        return tokens
    
    def tokens_to_dict(self, tokens: List[Dict]) -> Dict:
        """
        Convert tokens to a serializable dictionary
        
        Args:
            tokens: List of token dictionaries
            
        Returns:
            Dictionary with tokens and metadata
        """
        return {
            'tokens': tokens,
            'count': len(tokens),
            'total_duration': sum(t.get('duration', 0) for t in tokens)
        }


# Global instance
token_generator = TokenGenerator()
