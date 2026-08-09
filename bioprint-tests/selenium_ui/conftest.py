"""
BioPrint Selenium conftest.py
Shared fixtures for all UI test suites.
"""
import os
import time
import pytest
from selenium import webdriver
from selenium.webdriver.chrome.service import Service
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
from webdriver_manager.chrome import ChromeDriverManager
from dotenv import load_dotenv

load_dotenv()

pytest_plugins = ["helpers.report"]

BASE_URL = os.getenv("BIOPRINT_WEB_URL", "http://localhost:8081")
TEST_EMAIL = os.getenv("TEST_EMAIL", "test@bioprint.ai")
TEST_PASSWORD = os.getenv("TEST_PASSWORD", "Test@12345")
HEADLESS = os.getenv("HEADLESS", "false").lower() == "true"
DEFAULT_TIMEOUT = 20


def make_driver(headless: bool = HEADLESS) -> webdriver.Chrome:
    opts = Options()
    if headless:
        opts.add_argument("--headless=new")
    opts.add_argument("--no-sandbox")
    opts.add_argument("--disable-dev-shm-usage")
    opts.add_argument("--disable-gpu")
    opts.add_argument("--window-size=1440,900")
    opts.add_argument("--disable-web-security")
    opts.add_argument("--allow-running-insecure-content")
    # Suppress console noise
    opts.add_experimental_option("excludeSwitches", ["enable-logging"])
    opts.add_experimental_option("prefs", {"profile.default_content_setting_values.notifications": 2})
    service = Service(ChromeDriverManager().install())
    return webdriver.Chrome(service=service, options=opts)


@pytest.fixture(scope="session")
def driver():
    """Session-scoped Chrome driver — one browser for all tests."""
    d = make_driver()
    d.implicitly_wait(5)
    yield d
    d.quit()


@pytest.fixture(scope="session")
def logged_in_driver(driver):
    """Session-scoped driver already logged in to BioPrint."""
    from bioprint_tests_selenium.helpers.auth import login
    login(driver, TEST_EMAIL, TEST_PASSWORD)
    yield driver


@pytest.fixture(scope="function")
def fresh_driver():
    """Function-scoped driver — fresh browser for isolated tests."""
    d = make_driver()
    d.implicitly_wait(5)
    yield d
    d.quit()


def wait_for(driver, by, value, timeout=DEFAULT_TIMEOUT):
    return WebDriverWait(driver, timeout).until(
        EC.presence_of_element_located((by, value))
    )


def wait_for_visible(driver, by, value, timeout=DEFAULT_TIMEOUT):
    return WebDriverWait(driver, timeout).until(
        EC.visibility_of_element_located((by, value))
    )


def wait_for_clickable(driver, by, value, timeout=DEFAULT_TIMEOUT):
    return WebDriverWait(driver, timeout).until(
        EC.element_to_be_clickable((by, value))
    )


def by_testid(testid: str):
    """Returns (By.CSS_SELECTOR, selector) for a data-testid attribute."""
    return (By.CSS_SELECTOR, f'[data-testid="{testid}"]')


def find_testid(driver, testid: str, timeout=DEFAULT_TIMEOUT):
    """Wait for and return element by data-testid."""
    return WebDriverWait(driver, timeout).until(
        EC.presence_of_element_located((By.CSS_SELECTOR, f'[data-testid="{testid}"]'))
    )


def navigate(driver, path: str = ""):
    driver.get(f"{BASE_URL}/{path.lstrip('/')}")
    time.sleep(1)
