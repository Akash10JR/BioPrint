"""
BioPrint Appium Mobile Auth Helper
Provides login and logout navigation patterns on native device layout.
"""
import time

def login_mobile(driver, email: str, password: str) -> bool:
    if not driver:
        return False
    try:
        # Appium input field selectors using native locators
        email_field = driver.find_element(by="accessibility id", value="login-email-input")
        email_field.clear()
        email_field.send_keys(email)
        
        pwd_field = driver.find_element(by="accessibility id", value="login-password-input")
        pwd_field.clear()
        pwd_field.send_keys(password)
        
        submit_btn = driver.find_element(by="accessibility id", value="login-submit-btn")
        submit_btn.click()
        time.sleep(2)
        return True
    except Exception as e:
        print(f"[Appium Auth] Login step error: {e}")
        return False

def logout_mobile(driver) -> bool:
    if not driver:
        return False
    try:
        profile_tab = driver.find_element(by="accessibility id", value="tab-profile")
        profile_tab.click()
        time.sleep(1)
        
        signout_btn = driver.find_element(by="accessibility id", value="profile-signout-btn")
        signout_btn.click()
        time.sleep(1)
        return True
    except Exception as e:
        print(f"[Appium Auth] Logout step error: {e}")
        return False
