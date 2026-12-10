import os
import sys

# Ensure backend/ root is on sys.path for routes/ and services/ imports
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app import app
