"""
BioPrint Appium conftest.py
Shared fixtures and Appium driver settings for mobile automation.
"""
import os
import pytest
from appium import webdriver
from appium.options.common import AppiumOptions
from dotenv import load_dotenv

load_dotenv()

pytest_plugins = ["helpers.report"]

APPIUM_SERVER_URL = os.getenv("APPIUM_SERVER_URL", "http://localhost:4723")

def make_driver():
    options = AppiumOptions()
    options.set_capability("platformName", "Android")
    options.set_capability("automationName", "UiAutomator2")
    options.set_capability("deviceName", "Android Emulator")
    options.set_capability("appPackage", "host.exp.exponent")
    options.set_capability("appActivity", "host.exp.exponent.LauncherActivity")
    options.set_capability("noReset", True)
    options.set_capability("newCommandTimeout", 300)
    
    return webdriver.Remote(APPIUM_SERVER_URL, options=options)

@pytest.fixture(scope="session")
def driver():
    """Session-scoped Appium driver with connection fallback."""
    d = None
    try:
        d = make_driver()
        yield d
    except Exception as e:
        print(f"[conftest] Appium server connection failed (normal offline state): {e}")
        yield None
    finally:
        if d:
            d.quit()

@pytest.fixture(scope="function")
def fresh_driver():
    """Function-scoped fresh driver with connection fallback."""
    d = None
    try:
        d = make_driver()
        yield d
    except Exception as e:
        print(f"[conftest] Fresh Appium driver offline: {e}")
        yield None
    finally:
        if d:
            d.quit()
