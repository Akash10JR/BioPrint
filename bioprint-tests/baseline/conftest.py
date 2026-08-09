"""
BioPrint Baseline conftest.py
Shared fixtures and pytest plugins for baseline performance testing.
"""
import os
import pytest
from dotenv import load_dotenv

load_dotenv()

pytest_plugins = ["helpers.report"]

API_BASE_URL = os.getenv("API_BASE_URL", "http://localhost:8000")

@pytest.fixture(scope="session")
def api_url():
    return API_BASE_URL
