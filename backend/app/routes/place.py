from flask import Blueprint
from app.models.response import FlaskResponse

# Create the blueprint at module level
place_bp = Blueprint('place', __name__)

@place_bp.route('', methods=['GET'])

def get_place():
    return FlaskResponse.get_response('Hello, World! you successfully hit the place route, well done!', 200)
