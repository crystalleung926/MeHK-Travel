import os
from typing import Optional, Dict, List
from google.cloud import speech_v1
from google.cloud import texttospeech_v1
import io
import json
import re
import unicodedata


class GoogleClient:
    """Google Cloud services client for Speech-to-Text and Text-to-Speech"""
    
    def __init__(self):
        # Google Cloud Speech-to-Text and Text-to-Speech use Application Default Credentials
        # No API key needed - uses service account or ADC
        
        # Initialize Google Cloud clients
        try:
            self.speech_client = speech_v1.SpeechClient()
        except Exception as e:
            print(f"Failed to initialize Speech-to-Text client: {e}")
            raise e
        
        # Initialize Text-to-Speech client (optional - may require billing)
        try:
            self.tts_client = texttospeech_v1.TextToSpeechClient()
        except Exception as e:
            print(f"Text-to-Speech client not available: {e}")
            self.tts_client = None
        
        # Audio configuration for v1 API
        self.audio_config = texttospeech_v1.AudioConfig(
            audio_encoding=texttospeech_v1.AudioEncoding.MP3
        )
        
        # Voice configuration for v1 API
        self.voice = texttospeech_v1.VoiceSelectionParams(
            language_code="en-US",
            name="en-US-Wavenet-D",
            ssml_gender=texttospeech_v1.SsmlVoiceGender.NEUTRAL
        )
        
        # Google Cloud Speech-to-Text v1 API is the primary and only method
        
        # Supported language codes including auto detection
        self.supported_languages = ["yue-HK", "zh-CN", "zh-TW", "en-US", "auto"]
    
    
    def detect_audio_format(self, audio_data: bytes) -> str:
        """Detect audio format from file header"""
        if len(audio_data) < 12:
            return "unknown"
        
        # Check file signatures
        if audio_data[:4] == b'RIFF' and audio_data[8:12] == b'WAVE':
            return "WAV"
        elif audio_data[:3] == b'ID3' or audio_data[:2] == b'\xff\xfb':
            return "MP3"
        elif audio_data[:4] == b'OggS':
            return "OGG"
        elif audio_data[:4] == b'fLaC':
            return "FLAC"
        elif audio_data[:4] == b'1A\x45\xdf':
            return "WEBM"
        elif audio_data[:4] == b'Opus':
            return "OPUS"
        else:
            return "unknown"
    
    def validate_language(self, language: str) -> str:
        """Validate and return supported language code"""
        if language in self.supported_languages:
            return language
        else:
            return "en-US"
    
    def detect_language_auto(self, audio_data: bytes) -> str:
        """Simple auto language detection"""
        try:
            # Use Google's automatic language detection
            audio = speech_v1.RecognitionAudio(content=audio_data)
            config = speech_v1.RecognitionConfig(
                encoding=speech_v1.RecognitionConfig.AudioEncoding.WEBM_OPUS,
                sample_rate_hertz=48000,
                language_code="en-US",  # Start with English
                alternative_language_codes=self.supported_languages,
                enable_automatic_punctuation=True,
                model="default"
            )
            
            response = self.speech_client.recognize(config=config, audio=audio)
            
            if response.results:
                detected_language = response.results[0].language_code
                return detected_language
            else:
                return "en-US"
        except Exception as e:
            print(f"Auto language detection failed: {e}")
            return "en-US"

    def speech_to_text_multilingual(self, audio_data: bytes, language: str = "en-US") -> Dict[str, str]:
        """
        Convert speech to text using Google Cloud Speech-to-Text v1 API

        Args:
            audio_data: Raw audio data bytes
            language: Language code ("yue-HK", "zh-CN", "zh-TW", "en-US", "auto")

        Returns:
            Dictionary with transcribed text and language
        """
        try:
            # Handle auto detection
            if language == "auto":
                validated_language = self.detect_language_auto(audio_data)
            else:
                # Validate specified language
                validated_language = self.validate_language(language)
            
            # Detect audio format
            detected_format = self.detect_audio_format(audio_data)
            
            # Store the detected format for use in speech_to_text method
            self._last_detected_format = detected_format

            # Use Google Cloud Speech-to-Text v1 API
            transcribed_text = self.speech_to_text(audio_data, validated_language)

            result = {
                "text": transcribed_text.strip(),
                "detected_language": validated_language,
                "detected_format": detected_format,
                "confidence": "high" if transcribed_text else "low",
                "method": "google_cloud"
            }
            
            return result

        except Exception as e:
            print(f"Speech-to-text error: {e}")
            return {
                "text": "",
                "detected_language": "en-US",
                "detected_format": "unknown",
                "confidence": "low",
                "error": str(e),
                "method": "error"
            }
    
    def speech_to_text(self, audio_data: bytes, language_code: str = "en-US") -> str:
        """
        Convert speech audio to text using Google Speech-to-Text v1 API
        
        Args:
            audio_data: Raw audio data bytes
            language_code: Language code for speech recognition (default: "en-US")
            
        Returns:
            Transcribed text string
        """
        try:
            # Get detected format from the multilingual method
            detected_format = getattr(self, '_last_detected_format', 'unknown')
            
            # Use the correct encoding for the detected format
            if detected_format == "MP3":
                encoding = speech_v1.RecognitionConfig.AudioEncoding.MP3
            elif detected_format == "WAV":
                encoding = speech_v1.RecognitionConfig.AudioEncoding.LINEAR16
            elif detected_format == "WEBM":
                encoding = speech_v1.RecognitionConfig.AudioEncoding.WEBM_OPUS
            elif detected_format == "FLAC":
                encoding = speech_v1.RecognitionConfig.AudioEncoding.FLAC
            elif detected_format == "OGG":
                encoding = speech_v1.RecognitionConfig.AudioEncoding.OGG_OPUS
            else:
                # Fallback to MP3 if format is unknown
                encoding = speech_v1.RecognitionConfig.AudioEncoding.MP3
            
            # Use only the correct encoding - no need to try multiple
            encodings_to_try = [encoding]
            
            for encoding in encodings_to_try:
                try:
                    # Configure audio settings for v1 API
                    audio = speech_v1.RecognitionAudio(content=audio_data)
                    # Use appropriate model based on language
                    if language_code in ["yue-HK", "zh-CN", "zh-TW"]:
                        # Use default model for Chinese languages (better support)
                        model = "default"
                    else:
                        # Use latest_long for other languages
                        model = "latest_long"
                    
                    config = speech_v1.RecognitionConfig(
                        encoding=encoding,
                        sample_rate_hertz=48000,
                        language_code=language_code,
                        enable_automatic_punctuation=True,
                        model=model
                    )
                    
                    # Perform speech recognition
                    response = self.speech_client.recognize(config=config, audio=audio)
                    
                    # Extract transcribed text
                    if response.results:
                        transcribed_text = ""
                        for result in response.results:
                            if result.alternatives:
                                transcript = result.alternatives[0].transcript
                                transcribed_text += transcript
                        final_text = transcribed_text.strip()
                        return final_text
                    else:
                        continue
                        
                except Exception as encoding_error:
                    print(f"Error with encoding {encoding.name}: {encoding_error}")
                    continue
            
            return ""
                    
        except Exception as e:
            print(f"Speech-to-text API error: {e}")
            return ""
    
    def _clean_text_for_tts(self, text: str) -> str:
        """
        Clean text for text-to-speech by removing emojis and malformed Unicode characters
        
        Args:
            text: Input text that may contain emojis or malformed Unicode
            
        Returns:
            Cleaned text safe for TTS
        """
        if not text:
            return ""
        
        try:
            # Remove emojis and other non-text characters
            # Keep only letters, numbers, spaces, punctuation, and basic symbols
            cleaned_text = re.sub(r'[^\w\s.,!?;:()\-"\']', ' ', text)
            
            # Remove multiple spaces
            cleaned_text = re.sub(r'\s+', ' ', cleaned_text)
            
            # Remove any remaining malformed Unicode characters
            cleaned_text = cleaned_text.encode('utf-8', errors='ignore').decode('utf-8')
            
            # Normalize Unicode characters
            cleaned_text = unicodedata.normalize('NFKC', cleaned_text)
            
            return cleaned_text.strip()
            
        except Exception as e:
            print(f"Error cleaning text for TTS: {e}")
            # Fallback: return basic ASCII characters only
            return re.sub(r'[^\x00-\x7F]', ' ', text).strip()
    
    def text_to_speech(self, text: str, language_code: str = "en-US") -> Optional[bytes]:
        """
        Convert text to speech using Google Text-to-Speech v1 API
        
        Args:
            text: Text to convert to speech
            language_code: Language code for speech synthesis (default: "en-US")
            
        Returns:
            Audio data bytes or None if error
        """
        if self.tts_client is None:
            return None
            
        try:
            # Clean the text to remove emojis and malformed Unicode characters
            cleaned_text = self._clean_text_for_tts(text)
            
            if not cleaned_text:
                print("Warning: Text became empty after cleaning")
                return None
            
            # Create voice configuration for the specified language
            voice = texttospeech_v1.VoiceSelectionParams()
            voice.language_code = language_code
            
            # Set specific voice names for better quality
            if language_code == "yue-HK":
                voice.name = "yue-HK-Standard-B"  # Male Cantonese voice
                voice.ssml_gender = texttospeech_v1.SsmlVoiceGender.MALE
            elif language_code == "zh-CN":
                voice.name = "zh-CN-Wavenet-A"
                voice.ssml_gender = texttospeech_v1.SsmlVoiceGender.FEMALE
            elif language_code == "zh-TW":
                voice.name = "zh-TW-Wavenet-A"
                voice.ssml_gender = texttospeech_v1.SsmlVoiceGender.FEMALE
            elif language_code == "en-US":
                voice.name = "en-US-Wavenet-A"
                voice.ssml_gender = texttospeech_v1.SsmlVoiceGender.MALE
            else:
                # Default voice for other languages
                voice.ssml_gender = texttospeech_v1.SsmlVoiceGender.NEUTRAL
            
            # Synthesize speech using v1 API
            synthesis_input = texttospeech_v1.SynthesisInput(text=cleaned_text)
            response = self.tts_client.synthesize_speech(
                input=synthesis_input,
                voice=voice,
                audio_config=self.audio_config
            )
            
            return response.audio_content
            
        except Exception as e:
            print(f"Error in text-to-speech: {e}")
            return None
    
    def get_supported_languages(self) -> list:
        """Get list of supported languages for speech recognition"""
        return self.supported_languages
    
    def get_supported_voices(self, language_code: str = "en-US") -> list:
        """Get list of supported voices for a language"""
        try:
            voices = self.tts_client.list_voices(language_code=language_code)
            return [
                {
                    "name": voice.name,
                    "language_code": voice.language_codes[0],
                    "gender": voice.ssml_gender.name
                }
                for voice in voices.voices
            ]
        except Exception as e:
            print(f"Error getting voices: {e}")
            return []
    
    
    
    
   
    
    def get_supported_languages_with_codes(self) -> List[Dict[str, str]]:
        """Get list of supported languages with their codes"""
        return [
            {"name": "Cantonese", "code": "yue-HK", "model": "google-speech"},
            {"name": "Chinese (Simplified)", "code": "zh-CN", "model": "google-speech"},
            {"name": "Chinese (Traditional)", "code": "zh-TW", "model": "google-speech"},
            {"name": "English", "code": "en-US", "model": "google-speech"},
            {"name": "Auto-detect", "code": "auto", "model": "google-speech"}
        ]
