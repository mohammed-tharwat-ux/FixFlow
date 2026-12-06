"""Selenium smoke & UI checks for FixFlow Static Web on http://localhost:8787."""
import os
import sys
import time
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8787"
SHOTS = sys.argv[2] if len(sys.argv) > 2 else "screenshots"
os.makedirs(SHOTS, exist_ok=True)

opts = webdriver.ChromeOptions()
if os.environ.get("HEADLESS", "1") == "1":
    opts.add_argument("--headless=new")
opts.add_argument("--no-sandbox")
opts.add_argument("--window-size=1280,800")

d = webdriver.Chrome(options=opts)
wait = WebDriverWait(d, 8)
results = []


def shot(name):
    d.save_screenshot(os.path.join(SHOTS, name + ".png"))


def check(tid, name, cond, detail=""):
    results.append((tid, name, bool(cond)))
    print(("PASS" if cond else "FAIL"), tid, name, detail)


def find_theme_btn():
    return wait.until(
        EC.presence_of_element_located(
            (By.XPATH, "//button[contains(., 'Dark Mode') or contains(., 'Light Mode')]")
        )
    )


try:
    # TC-01: Page loads and shows login form
    d.get(BASE)
    user_box = wait.until(
        EC.presence_of_element_located((By.CSS_SELECTOR, "input[placeholder*='john_user'], input[type='text']"))
    )
    pass_box = d.find_element(By.CSS_SELECTOR, "input[type='password']")
    sign_btn = d.find_element(
        By.XPATH,
        "//button[contains(translate(., 'abcdefghijklmnopqrstuvwxyz', 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'), 'SIGN IN')]",
    )
    check(
        "TC-01",
        "Login form rendered on base URL",
        user_box.is_displayed() and pass_box.is_displayed() and sign_btn.is_displayed(),
        d.current_url,
    )
    shot("TC-01-login-page")

    # TC-02: Theme toggle works without stale element
    theme_btn = find_theme_btn()
    before_txt = theme_btn.text
    theme_btn.click()
    time.sleep(0.4)
    after_btn = find_theme_btn()
    after_txt = after_btn.text
    check(
        "TC-02",
        "Theme toggle button clickable",
        after_btn.is_displayed(),
        f"{before_txt} -> {after_txt}",
    )
    shot("TC-02-theme-toggle")

    # TC-03: Login submits and updates app view
    user_box = wait.until(
        EC.presence_of_element_located((By.CSS_SELECTOR, "input[placeholder*='john_user'], input[type='text']"))
    )
    pass_box = d.find_element(By.CSS_SELECTOR, "input[type='password']")
    sign_btn = d.find_element(
        By.XPATH,
        "//button[contains(translate(., 'abcdefghijklmnopqrstuvwxyz', 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'), 'SIGN IN')]",
    )
    user_box.clear()
    user_box.send_keys("john_user")
    pass_box.clear()
    pass_box.send_keys("Password123!")
    sign_btn.click()
    time.sleep(0.8)
    body_txt = d.find_element(By.ID, "app").text.strip()
    check("TC-03", "Login submits and updates app view", len(body_txt) > 0, body_txt[:80].replace("\n", " "))
    shot("TC-03-after-login")
finally:
    d.quit()

p = sum(1 for r in results if r[2])
f = len(results) - p
print(f"\nTOTAL {len(results)}  PASS {p}  FAIL {f}")
sys.exit(1 if f else 0)
