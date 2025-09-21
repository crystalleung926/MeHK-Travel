from flask import Response
import json
from typing import Any, Dict, Optional

class APIResponse:
    """Internal API response model for consistent data handling"""
    
    def __init__(self, success: bool, data: Any = None, message: str = "", error: str = "", error_code: str = None):
        self.success = success
        self.data = data or {}
        self.message = message
        self.error = error
        self.error_code = error_code
    
    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary format"""
        result = {
            'success': self.success,
        }
        
        if self.success:
            if self.message:
                result['message'] = self.message
            if self.data:
                result['data'] = self.data
        else:
            if self.error:
                result['error'] = self.error
            if self.error_code:
                result['error_code'] = self.error_code
        
        return result

class FlaskResponse:
    """Flask response utility for consistent API responses"""
    
    @staticmethod
    def create_success_response(data: Any = None, message: str = "Success") -> APIResponse:
        """Create a success APIResponse object"""
        return APIResponse(success=True, data=data, message=message)
    
    @staticmethod
    def create_error_response(error: str, error_code: str = None) -> APIResponse:
        """Create an error APIResponse object"""
        return APIResponse(success=False, error=error, error_code=error_code)
    
    @staticmethod
    def success(data: Any = None, message: str = "Success", status_code: int = 200) -> Response:
        """Create a success response"""
        response_data = {
            'success': True,
            'message': message
        }
        if data is not None:
            response_data['data'] = data
        
        return Response(
            json.dumps(response_data),
            status=status_code,
            mimetype='application/json'
        )
    
    @staticmethod
    def error(message: str, status_code: int = 400, error_code: Optional[str] = None) -> Response:
        """Create an error response"""
        response_data = {
            'success': False,
            'error': message
        }
        if error_code:
            response_data['error_code'] = error_code
        
        return Response(
            json.dumps(response_data),
            status=status_code,
            mimetype='application/json'
        )
    
    @staticmethod
    def get_response(message: str, status_code: int) -> Response:
        """Legacy method for backward compatibility"""
        if status_code >= 200 and status_code < 300:
            return FlaskResponse.success(message=message, status_code=status_code)
        else:
            return FlaskResponse.error(message=message, status_code=status_code)
    
    @staticmethod
    def validation_error(message: str, errors: Optional[Dict[str, Any]] = None) -> Response:
        """Create a validation error response"""
        response_data = {
            'success': False,
            'error': message,
            'error_type': 'validation_error'
        }
        if errors:
            response_data['validation_errors'] = errors
        
        return Response(
            json.dumps(response_data),
            status=422,
            mimetype='application/json'
        )
    
    @staticmethod
    def not_found(message: str = "Resource not found") -> Response:
        """Create a 404 not found response"""
        return FlaskResponse.error(message=message, status_code=404, error_code="NOT_FOUND")
    
    @staticmethod
    def unauthorized(message: str = "Unauthorized") -> Response:
        """Create a 401 unauthorized response"""
        return FlaskResponse.error(message=message, status_code=401, error_code="UNAUTHORIZED")
    
    @staticmethod
    def forbidden(message: str = "Forbidden") -> Response:
        """Create a 403 forbidden response"""
        return FlaskResponse.error(message=message, status_code=403, error_code="FORBIDDEN")
    
    @staticmethod
    def internal_error(message: str = "Internal server error") -> Response:
        """Create a 500 internal server error response"""
        return FlaskResponse.error(message=message, status_code=500, error_code="INTERNAL_ERROR")
    
    @staticmethod
    def from_api_response(api_response: APIResponse, status_code: int = None) -> Response:
        """Convert APIResponse to Flask Response"""
        if status_code is None:
            status_code = 200 if api_response.success else 400
        
        response_data = api_response.to_dict()
        
        return Response(
            json.dumps(response_data),
            status=status_code,
            mimetype='application/json'
        )