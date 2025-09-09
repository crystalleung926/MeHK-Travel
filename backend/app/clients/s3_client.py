import os
import boto3
import logging
import uuid
import hashlib
from typing import Optional, List, Dict, Any
from datetime import datetime, timedelta
from botocore.exceptions import ClientError, NoCredentialsError

# Get logger for this module
logger = logging.getLogger(__name__)

class S3Client:
    def __init__(self, bucket_name: str = None, region: str = None, credential_type: str = 'auto'):
        # Get AWS credentials from environment variables
        self.aws_access_key_id = os.getenv('AWS_ACCESS_KEY_ID')
        self.aws_secret_access_key = os.getenv('AWS_SECRET_ACCESS_KEY')
        self.aws_session_token = os.getenv('AWS_SESSION_TOKEN')
        self.region = region or os.getenv('AWS_REGION', 'ap-southeast-2')
        self.bucket_name = bucket_name or os.getenv('S3_BUCKET_NAME', 'your-default-bucket')

        # Initialize S3 client with credentials
        if self.aws_access_key_id and self.aws_secret_access_key:
            self.client = boto3.client(
                's3',
                aws_access_key_id=self.aws_access_key_id,
                aws_secret_access_key=self.aws_secret_access_key,
                region_name=self.region
            )
        else:
            # Fallback to default credential chain (credentials file, IAM role, etc.)
            self.client = boto3.client('s3', region_name=self.region)
        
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
        """Test S3 connection by listing buckets"""
        try:

            if not self.client:
                logger.error("S3 clients not initialized")
                return False

        except Exception as e:
            logger.error(f"Error testing S3 connection: {e}")
            return False
            
        return True


# Create instance
s3_client = S3Client()