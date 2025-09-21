import os
import boto3
import logging
import uuid
import hashlib
import json
from typing import Optional, List, Dict, Any
from datetime import datetime, timedelta
from botocore.exceptions import ClientError, NoCredentialsError

# Get logger for this module
logger = logging.getLogger(__name__)

class AWSClient:
    def __init__(self, bucket_name: str = None, region: str = None, credential_type: str = 'auto'):
        # Get AWS credentials from environment variables
        self.aws_access_key_id = os.getenv('AWS_ACCESS_KEY_ID')
        self.aws_secret_access_key = os.getenv('AWS_SECRET_ACCESS_KEY')
        self.aws_session_token = os.getenv('AWS_SESSION_TOKEN')
        self.region = region or os.getenv('AWS_REGION', 'ap-southeast-2')
        self.bucket_name = bucket_name or os.getenv('S3_BUCKET_NAME', 'your-default-bucket')

        # Initialize AWS clients with credentials
        if self.aws_access_key_id and self.aws_secret_access_key:
            self.s3_client = boto3.client(
                's3',
                aws_access_key_id=self.aws_access_key_id,
                aws_secret_access_key=self.aws_secret_access_key,
                region_name=self.region
            )
            self.bedrock_client = boto3.client(
                'bedrock-runtime',
                aws_access_key_id=self.aws_access_key_id,
                aws_secret_access_key=self.aws_secret_access_key,
                region_name=self.region
            )
        else:
            # Fallback to default credential chain (credentials file, IAM role, etc.)
            self.s3_client = boto3.client('s3', region_name=self.region)
            self.bedrock_client = boto3.client('bedrock-runtime', region_name=self.region)
        
        self.test_connection()
        # S3 prefixes for multi-tenant organized storage
        self.PREFIXES = {
            'input': 'datasets/input',
            'work': 'datasets/work', 
            'output': 'datasets/output',
            'temp': 'datasets/temp',
            'shared': 'datasets/shared',  # For shared resources
            'templates': 'datasets/templates'  # For processing templates
        }
        
    def test_connection(self) -> bool:
        """Test AWS connections"""
        try:
            if not self.s3_client or not self.bedrock_client:
                logger.error("AWS clients not initialized")
                return False

            # Test S3 connection
            self.s3_client.list_buckets()
            logger.info("S3 connection successful")
            
            # Test Bedrock connection
            self.bedrock_client.list_foundation_models()
            logger.info("Bedrock connection successful")
            
        except Exception as e:
            logger.error(f"Error testing AWS connections: {e}")
            return False
            
        return True

    # S3 Methods
    def upload_file(self, file_path: str, s3_key: str, bucket: str = None) -> bool:
        """Upload a file to S3"""
        try:
            bucket = bucket or self.bucket_name
            self.s3_client.upload_file(file_path, bucket, s3_key)
            logger.info(f"File uploaded to s3://{bucket}/{s3_key}")
            return True
        except Exception as e:
            logger.error(f"Error uploading file to S3: {e}")
            return False

    def download_file(self, s3_key: str, local_path: str, bucket: str = None) -> bool:
        """Download a file from S3"""
        try:
            bucket = bucket or self.bucket_name
            self.s3_client.download_file(bucket, s3_key, local_path)
            logger.info(f"File downloaded from s3://{bucket}/{s3_key}")
            return True
        except Exception as e:
            logger.error(f"Error downloading file from S3: {e}")
            return False

    def generate_presigned_url(self, s3_key: str, expiration: int = 3600, bucket: str = None) -> str:
        """Generate a presigned URL for S3 object"""
        try:
            bucket = bucket or self.bucket_name
            url = self.s3_client.generate_presigned_url(
                'get_object',
                Params={'Bucket': bucket, 'Key': s3_key},
                ExpiresIn=expiration
            )
            return url
        except Exception as e:
            logger.error(f"Error generating presigned URL: {e}")
            return None

    # Bedrock Methods
    def invoke_bedrock_model(self, model_id: str, messages: list, params: dict = None) -> str:
        """Invoke a Bedrock model"""
        try:
            # Map model names to Bedrock model IDs
            model_mapping = {
                "claude-3-sonnet": "anthropic.claude-3-sonnet-20240229-v1:0",
                "claude-3-haiku": "anthropic.claude-3-haiku-20240307-v1:0",
                "claude-2": "anthropic.claude-v2:1",
                "claude-instant": "anthropic.claude-instant-v1",
                "titan-text": "amazon.titan-text-v1",
                "llama2-13b": "meta.llama2-13b-chat-v1",
                "llama2-70b": "meta.llama2-70b-chat-v1"
            }
            
            bedrock_model_id = model_mapping.get(model_id, model_id)
            
            # Prepare messages for Bedrock
            bedrock_messages = self._prepare_messages_for_bedrock(messages)
            
            # Create request body based on model
            if "claude" in bedrock_model_id.lower():
                body = self._create_claude_request(bedrock_messages, params or {})
            elif "llama" in bedrock_model_id.lower():
                body = self._create_llama_request(bedrock_messages, params or {})
            else:
                body = self._create_titan_request(bedrock_messages, params or {})
            
            # Invoke Bedrock model
            response = self.bedrock_client.invoke_model(
                modelId=bedrock_model_id,
                body=json.dumps(body),
                contentType='application/json'
            )
            
            # Parse response
            response_body = json.loads(response['body'].read())
            return self._extract_response_text(response_body, bedrock_model_id)
            
        except Exception as e:
            logger.error(f"Bedrock model invocation failed: {e}")
            raise e

    def _prepare_messages_for_bedrock(self, messages: list) -> list:
        """Prepare messages for Bedrock format"""
        bedrock_messages = []
        for msg in messages:
            role = msg.get('role', 'user')
            content = msg.get('content', '')
            
            if role == 'user':
                bedrock_messages.append({"role": "user", "content": content})
            elif role == 'assistant':
                bedrock_messages.append({"role": "assistant", "content": content})
        
        return bedrock_messages

    def _create_claude_request(self, messages: list, params: dict) -> dict:
        """Create request body for Claude models"""
        system_message = None
        conversation_messages = []
        
        for msg in messages:
            if msg.get('role') == 'system':
                system_message = msg.get('content', '')
            else:
                conversation_messages.append(msg)
        
        body = {
            "anthropic_version": "bedrock-2023-05-31",
            "max_tokens": params.get('max_tokens', 1000),
            "temperature": params.get('temperature', 0.7),
            "top_p": params.get('top_p', 1.0),
            "messages": conversation_messages
        }
        
        if system_message:
            body["system"] = system_message
        
        return body

    def _create_llama_request(self, messages: list, params: dict) -> dict:
        """Create request body for Llama models"""
        prompt = ""
        for msg in messages:
            role = msg.get('role', 'user')
            content = msg.get('content', '')
            
            if role == 'system':
                prompt += f"System: {content}\n"
            elif role == 'user':
                prompt += f"Human: {content}\n"
            elif role == 'assistant':
                prompt += f"Assistant: {content}\n"
        
        prompt += "Assistant:"
        
        return {
            "prompt": prompt,
            "max_gen_len": params.get('max_tokens', 1000),
            "temperature": params.get('temperature', 0.7),
            "top_p": params.get('top_p', 1.0)
        }

    def _create_titan_request(self, messages: list, params: dict) -> dict:
        """Create request body for Titan models"""
        prompt = ""
        for msg in messages:
            role = msg.get('role', 'user')
            content = msg.get('content', '')
            
            if role == 'system':
                prompt += f"System: {content}\n"
            elif role == 'user':
                prompt += f"Human: {content}\n"
            elif role == 'assistant':
                prompt += f"Assistant: {content}\n"
        
        return {
            "inputText": prompt,
            "textGenerationConfig": {
                "maxTokenCount": params.get('max_tokens', 1000),
                "temperature": params.get('temperature', 0.7),
                "topP": params.get('top_p', 1.0)
            }
        }

    def _extract_response_text(self, response_body: dict, model_id: str) -> str:
        """Extract response text from Bedrock response"""
        try:
            if "claude" in model_id.lower():
                return response_body.get('content', [{}])[0].get('text', '')
            elif "llama" in model_id.lower():
                return response_body.get('generation', '')
            elif "titan" in model_id.lower():
                return response_body.get('results', [{}])[0].get('outputText', '')
            else:
                return str(response_body)
        except Exception as e:
            logger.error(f"Failed to extract response text: {e}")
            return ""

    def get_available_bedrock_models(self) -> list:
        """Get list of available Bedrock models"""
        try:
            response = self.bedrock_client.list_foundation_models()
            models = []
            for model in response.get('modelSummaries', []):
                models.append({
                    'modelId': model['modelId'],
                    'modelName': model['modelName'],
                    'providerName': model['providerName']
                })
            return models
        except Exception as e:
            logger.error(f"Failed to get Bedrock models: {e}")
            return []


# Create instance
aws_client = AWSClient()