"""
Hearing Pipeline
Processes voice input from hearing users
Voice → Text → Tokens → Avatar
"""

import logging
from typing import Dict, Optional
from ml.speech_to_text import get_stt_instance
from language.text_normalizer import normalizer
from language.token_generator import token_generator

logger = logging.getLogger(__name__)

class HearingPipeline:
    """Pipeline for processing voice input from hearing users"""
    
    def __init__(self, whisper_model: str = "base"):
        """
        Initialize hearing pipeline
        
        Args:
            whisper_model: Whisper model size to use
        """
        self.whisper_model = whisper_model
        self.stt = None
        logger.info(f"Hearing pipeline initialized with model: {whisper_model}")
    
    def process_audio(self, audio_data: bytes, language: str = None) -> Dict:
        """
        Process audio through the complete pipeline
        
        Args:
            audio_data: Audio bytes (WAV format)
            language: Language code (None for auto-detection)
            
        Returns:
            Dictionary with text, tokens, and metadata
        """
        try:
            # Step 1: Speech to Text
            if self.stt is None:
                self.stt = get_stt_instance(self.whisper_model)
            
            stt_result = self.stt.transcribe_audio(audio_data, language)
            
            if not stt_result['success']:
                return {
                    'success': False,
                    'error': 'Speech recognition failed',
                    'details': stt_result.get('error', '')
                }
            
            text = stt_result['text']
            logger.info(f"Transcribed: '{text}'")
            
            # Step 2: Normalize text
            normalized_text = normalizer.normalize(text)
            
            # Step 3: Generate tokens
            tokens = token_generator.generate_tokens(normalized_text)
            token_data = token_generator.tokens_to_dict(tokens)
            
            return {
                'success': True,
                'original_text': text,
                'normalized_text': normalized_text,
                'tokens': token_data['tokens'],
                'token_count': token_data['count'],
                'total_duration': token_data['total_duration'],
                'language': stt_result['language']
            }
            
        except Exception as e:
            logger.error(f"Pipeline error: {e}")
            return {
                'success': False,
                'error': 'Pipeline processing failed',
                'details': str(e)
            }
    
    def process_text(self, text: str) -> Dict:
        """
        Process text directly (bypass STT)
        Used when hearing user types instead of speaking
        
        Args:
            text: Input text
            
        Returns:
            Dictionary with tokens and metadata
        """
        try:
            # Normalize text
            normalized_text = normalizer.normalize(text)
            
            # Generate tokens
            tokens = token_generator.generate_tokens(normalized_text)
            token_data = token_generator.tokens_to_dict(tokens)
            
            return {
                'success': True,
                'original_text': text,
                'normalized_text': normalized_text,
                'tokens': token_data['tokens'],
                'token_count': token_data['count'],
                'total_duration': token_data['total_duration']
            }
            
        except Exception as e:
            logger.error(f"Text processing error: {e}")
            return {
                'success': False,
                'error': 'Text processing failed',
                'details': str(e)
            }


# Global instance
hearing_pipeline = HearingPipeline()
