"""
BioPrint Auth Helper for Selenium Tests
Handles login via the Expo Web UI.
"""
import time
import os
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC

BASE_URL = os.getenv("BIOPRINT_WEB_URL", "http://localhost:8081")
DEFAULT_TIMEOUT = 20


def login(driver, email: str, password: str, timeout: int = DEFAULT_TIMEOUT) -> bool:
    """
    Logs into BioPrint via the web UI.
    Returns True if login was successful, False otherwise.
    """
    driver.get(BASE_URL)
    time.sleep(2)  # Let Expo web hydrate

    try:
        # Wait for login screen
        email_input = WebDriverWait(driver, timeout).until(
            EC.presence_of_element_located(
                (By.CSS_SELECTOR, '[data-testid="login-email-input"]')
            )
        )
        email_input.clear()
        email_input.send_keys(email)

        password_input = driver.find_element(
            By.CSS_SELECTOR, '[data-testid="login-password-input"]'
        )
        password_input.clear()
        password_input.send_keys(password)

        submit_btn = driver.find_element(
            By.CSS_SELECTOR, '[data-testid="login-submit-btn"]'
        )
        submit_btn.click()

        # Wait for navigation to Home screen after login
        WebDriverWait(driver, timeout).until(
            EC.presence_of_element_located(
                (By.CSS_SELECTOR, '[data-testid="home-screen"]')
            )
        )
        return True

    except Exception as e:
        print(f"[auth.py] Login failed: {e}")
        return False


def logout(driver, timeout: int = DEFAULT_TIMEOUT) -> bool:
    """Navigate to Profile tab and sign out."""
    try:
        profile_tab = WebDriverWait(driver, timeout).until(
            EC.element_to_be_clickable(
                (By.CSS_SELECTOR, '[data-testid="tab-profile"]')
            )
        )
        profile_tab.click()
        time.sleep(1)

        signout_btn = WebDriverWait(driver, timeout).until(
            EC.element_to_be_clickable(
                (By.CSS_SELECTOR, '[data-testid="profile-signout-btn"]')
            )
        )
        signout_btn.click()
        time.sleep(2)
        return True
    except Exception as e:
        print(f"[auth.py] Logout failed: {e}")
        return False


def is_logged_in(driver, timeout: int = 5) -> bool:
    """Check if user is currently logged in by looking for home-screen testid."""
    try:
        WebDriverWait(driver, timeout).until(
            EC.presence_of_element_located(
                (By.CSS_SELECTOR, '[data-testid="home-screen"]')
            )
        )
        return True
    except Exception:
        return False
