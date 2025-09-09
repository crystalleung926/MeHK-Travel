import os
from app.routes.route import create_app

application = create_app()

if __name__ == '__main__':
    # Use Flask's development server for local development
    # In production, this will be served by Waitress via Docker
    port = int(os.environ.get('PORT', 5001))
    application.run(host='0.0.0.0', port=port, debug=True)
