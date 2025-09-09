from flask import Response
import json
class FlaskResponse:
    @staticmethod
    def get_response(message: str, status_code: int):
        return Response(json.dumps({'message': message}), status=status_code)