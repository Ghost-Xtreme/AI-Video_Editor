"""Uvicorn entry point for the AYNX Video Editing AI backend.

Start the server from this directory with::

    python -m uvicorn main:app
"""

from app.factory import create_app


app = create_app()
