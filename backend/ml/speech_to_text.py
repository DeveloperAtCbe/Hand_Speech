"""
Speech-to-Text Module
Wrapper for OpenAI Whisper model
"""

import whisper
import torch
import numpy as np
import io
import logging
from typing import Optional, Dict

logger = logging.getLogger(__name__)

class SpeechToText:
    """Handles speech-to-text conversion using Whisper"""
    
    def __init__(self, model_name: str = "base", device: str = "cpu"):
        """
        Initialize Whisper model
        
        Args:
            model_name: Whisper model size (tiny, base, small, medium, large)
            device: Device to run on (cpu or cuda)
        """
        self.model_name = model_name
        self.device = device
        self.model = None
        logger.info(f"Initializing Whisper model: {model_name} on {device}")
        
    def load_model(self):
        """Load Whisper model (lazy loading)"""
        if self.model is None:
            try:
                self.model = whisper.load_model(self.model_name, device=self.device)
                logger.info(f"Whisper model {self.model_name} loaded successfully")
            except Exception as e:
                logger.error(f"Failed to load Whisper model: {e}")
                raise
    
    def transcribe_audio(self, audio_data: bytes, language: str = None) -> Dict[str, any]:
        """
        Transcribe audio to text
        
        Args:
            audio_data: Audio data in bytes (WAV format)
            language: Language code (None for auto-detection, "en" for English, etc.)
            
        Returns:
            Dictionary with 'text', 'confidence', and 'language'
        """
        try:
            # Load model if not already loaded
            self.load_model()
            
            logger.info(f"Transcribing audio: {len(audio_data)} bytes, language={'auto-detect' if language is None else language}")
            
            # Parse WAV header to get actual audio data
            # WAV format: RIFF header (12 bytes) + fmt chunk + data chunk
            if len(audio_data) < 44:
                raise ValueError(f"Audio data too short: {len(audio_data)} bytes (minimum 44 bytes for WAV)")
            
            # Check if it's a valid WAV file
            if audio_data[:4] == b'RIFF' and audio_data[8:12] == b'WAVE':
                logger.info("Detected WAV format with header")
                # Find the data chunk
                data_offset = 44  # Standard WAV header size
                # Skip to actual PCM data (after 'data' marker and size)
                audio_samples = audio_data[data_offset:]
            else:
                logger.info("No WAV header detected, treating as raw PCM")
                audio_samples = audio_data
            
            # Convert bytes to numpy array
            # Assuming 16-bit PCM format
            try:
                audio_array = np.frombuffer(audio_samples, dtype=np.int16).astype(np.float32) / 32768.0
                logger.info(f"Audio array shape: {audio_array.shape}, duration: ~{len(audio_array)/16000:.2f}s @ 16kHz")
            except Exception as e:
                logger.error(f"Failed to parse audio data: {e}")
                raise ValueError(f"Invalid audio format: {e}")
            
            # Validate audio length
            if len(audio_array) < 1600:  # Less than 0.1 seconds at 16kHz
                raise ValueError(f"Audio too short: {len(audio_array)} samples ({len(audio_array)/16000:.2f}s)")
            
            # Transcribe with optional language parameter
            transcribe_options = {
                "fp16": False,  # Use FP32 for CPU
                "verbose": False,  # Disable verbose to reduce noise
                "temperature": 0.0,  # Use greedy decoding for consistency
                "compression_ratio_threshold": 2.4,
                "logprob_threshold": -1.0,
                "no_speech_threshold": 0.6
            }
            
            # Only set language if explicitly specified
            if language is not None:
                transcribe_options["language"] = language
            
            logger.info("Starting Whisper transcription...")
            result = self.model.transcribe(audio_array, **transcribe_options)
            
            text = result["text"].strip()
            detected_language = result.get("language", "unknown")
            
            logger.info(f"✓ Transcription complete: '{text}' (language: {detected_language})")
            
            return {
                "text": text,
                "language": detected_language,
                "success": True
            }
            
        except Exception as e:
            logger.error(f"Transcription error: {e}")
            return {
                "text": "",
                "language": language,
                "success": False,
                "error": str(e)
            }
    
    def transcribe_file(self, audio_path: str, language: str = None) -> Dict[str, any]:
        """
        Transcribe audio file to text
        
        Args:
            audio_path: Path to audio file
            language: Language code (None for auto-detection)
            
        Returns:
            Dictionary with transcription results
        """
        try:
            self.load_model()
            
            logger.info(f"Transcribing file: {audio_path}, language={'auto-detect' if language is None else language}")
            
            # Transcribe with optional language parameter
            transcribe_options = {
                "fp16": False,
                "verbose": True
            }
            
            if language is not None:
                transcribe_options["language"] = language
            
            result = self.model.transcribe(audio_path, **transcribe_options)
            
            text = result["text"].strip()
            detected_language = result.get("language", "unknown")
            
            logger.info(f"Transcribed file: '{text}' (detected language: {detected_language})")
            
            return {
                "text": text,
                "language": detected_language,
                "success": True
            }
            
        except Exception as e:
            logger.error(f"File transcription error: {e}")
            return {
                "text": "",
                "language": language,
                "success": False,
                "error": str(e)
            }


# Global instance
_stt_instance = None

def get_stt_instance(model_name: str = "base", device: str = "cpu") -> SpeechToText:
    """Get or create global STT instance"""
    global _stt_instance
    if _stt_instance is None:
        _stt_instance = SpeechToText(model_name, device)
    return _stt_instance
