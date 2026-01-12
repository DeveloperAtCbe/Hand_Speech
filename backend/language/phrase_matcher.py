"""
Phrase Matcher
Matches text against known phrases in the sign language dictionary
"""

import json
import os
import logging
from typing import Optional, List, Dict

logger = logging.getLogger(__name__)

class PhraseMatcher:
    """Matches text to known sign language phrases"""
    
    def __init__(self, schema_path: str = None):
        """
        Initialize phrase matcher
        
        Args:
            schema_path: Path to sign_schema.json
        """
        if schema_path is None:
            # Default to avatar/sign_schema.json
            base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
            schema_path = os.path.join(base_dir, 'avatar', 'sign_schema.json')
        
        self.schema_path = schema_path
        self.phrases = {}
        self.load_schema()
    
    def load_schema(self):
        """Load phrase dictionary from JSON schema"""
        try:
            with open(self.schema_path, 'r') as f:
                schema = json.load(f)
                self.phrases = schema.get('phrases', {})
            logger.info(f"Loaded {len(self.phrases)} phrases from schema")
        except Exception as e:
            logger.error(f"Failed to load schema: {e}")
            self.phrases = {}
    
    def match_phrase(self, text: str) -> Optional[Dict]:
        """
        Try to match text to a known phrase
        
        Args:
            text: Normalized text to match
            
        Returns:
            Phrase data if found, None otherwise
        """
        text = text.lower().strip()
        
        if text in self.phrases:
            logger.debug(f"Matched phrase: '{text}'")
            return {
                'phrase': text,
                'phrase_id': self.phrases[text]['phrase_id'],
                'tokens': self.phrases[text]['tokens'],
                'duration': self.phrases[text].get('duration', 1.5)
            }
        
        return None
    
    def match_phrases_in_text(self, text: str) -> List[Dict]:
        """
        Find all matching phrases in text (greedy longest match)
        
        Args:
            text: Normalized text
            
        Returns:
            List of matched phrases with positions
        """
        text = text.lower().strip()
        words = text.split()
        matches = []
        i = 0
        
        while i < len(words):
            # Try to match longest phrase first
            matched = False
            for length in range(min(5, len(words) - i), 0, -1):
                phrase_candidate = ' '.join(words[i:i+length])
                phrase_data = self.match_phrase(phrase_candidate)
                
                if phrase_data:
                    matches.append({
                        'start_word': i,
                        'end_word': i + length,
                        'phrase': phrase_candidate,
                        'phrase_data': phrase_data
                    })
                    i += length
                    matched = True
                    break
            
            if not matched:
                i += 1
        
        return matches
    
    def get_unmatched_words(self, text: str, matches: List[Dict]) -> List[str]:
        """
        Get words that weren't matched to phrases
        
        Args:
            text: Original text
            matches: List of phrase matches
            
        Returns:
            List of unmatched words
        """
        words = text.lower().strip().split()
        matched_indices = set()
        
        for match in matches:
            for i in range(match['start_word'], match['end_word']):
                matched_indices.add(i)
        
        unmatched = [words[i] for i in range(len(words)) if i not in matched_indices]
        return unmatched


# Global instance
phrase_matcher = PhraseMatcher()
