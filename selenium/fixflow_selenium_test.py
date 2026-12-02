"""Selenium tests for the FixFlow web pages. Usage: python fixflow_selenium_test.py [base_url] [screenshots_dir]
Requires: pip install selenium ; Chrome installed ; FixFlow server running."""
import sys, os, time
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import Select

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8080"
SHOTS = sys.argv[2] if len(sys.argv) > 2 else "screenshots"
os.makedirs(SHOTS, exist_ok=True)
opts = webdriver.ChromeOptions()
if os.environ.get("HEADLESS", "1") == "1": opts.add_argument("--headless=new")
opts.add_argument("--no-sandbox"); opts.add_argument("--window-size=1100,800")
d = webdriver.Chrome(options=opts)
results = []
d.implicitly_wait(3)
def click(i):
    d.find_element(By.ID, i).click(); time.sleep(0.7)

def shot(n): d.save_screenshot(os.path.join(SHOTS, n + ".png"))
def check(tid, name, cond, detail=""):
    results.append((tid, name, bool(cond)))
    print(("PASS" if cond else "FAIL"), tid, name, detail)
def login(u, p):
    d.get(BASE + "/login")
    d.find_element(By.ID, "username").clear(); d.find_element(By.ID, "username").send_keys(u)
    d.find_element(By.ID, "password").send_keys(p); click("loginBtn")
def logout(): d.get(BASE + "/logout")
def text(i): return d.find_element(By.ID, i).text

try:
    # TC-01 valid login
    login("john_user", "Password123!")
    check("TC-01", "Valid login opens dashboard", d.current_url.endswith("/dashboard") and "Welcome" in text("welcome"), text("welcome")); shot("TC-01-valid-login")
    logout()
    # TC-02 invalid login
    login("john_user", "WrongPassword9!")
    check("TC-02", "Invalid password shows error", "Invalid" in text("error") and "/login" in d.current_url, text("error")); shot("TC-02-invalid-login")
    # TC-03 empty login
    login("", "")
    check("TC-03", "Empty credentials rejected", len(d.find_elements(By.ID, "error")) == 1, text("error")); shot("TC-03-empty-login")
    # TC-04 valid registration
    uname = "sel_" + str(int(time.time()))[-7:]
    d.get(BASE + "/register")
    d.find_element(By.ID, "fullName").send_keys("Selenium Tester"); d.find_element(By.ID, "username").send_keys(uname)
    d.find_element(By.ID, "email").send_keys(uname + "@fixflow.com"); d.find_element(By.ID, "password").send_keys("Password123!")
    click("registerBtn")
    check("TC-04", "Valid registration redirects to login with success message", "/login" in d.current_url and "successful" in text("message"), text("message")); shot("TC-04-register-valid")
    # TC-05 invalid registration (weak password)
    d.get(BASE + "/register")
    d.find_element(By.ID, "fullName").send_keys("Bad User"); d.find_element(By.ID, "username").send_keys("bad" + uname)
    d.find_element(By.ID, "email").send_keys("bad" + uname + "@fixflow.com"); d.find_element(By.ID, "password").send_keys("123")
    click("registerBtn")
    check("TC-05", "Weak password registration rejected", len(d.find_elements(By.ID, "error")) == 1, text("error")); shot("TC-05-register-invalid")
    # TC-06 duplicate username
    d.get(BASE + "/register")
    d.find_element(By.ID, "fullName").send_keys("Dup"); d.find_element(By.ID, "username").send_keys(uname)
    d.find_element(By.ID, "email").send_keys("dup" + uname + "@fixflow.com"); d.find_element(By.ID, "password").send_keys("Password123!")
    click("registerBtn")
    check("TC-06", "Duplicate username rejected", "already exists" in text("error"), text("error")); shot("TC-06-register-duplicate")
    # TC-07 create ticket valid
    login(uname, "Password123!")
    d.get(BASE + "/tickets/new")
    title = "Selenium ticket " + uname
    d.find_element(By.ID, "title").send_keys(title); d.find_element(By.ID, "description").send_keys("Projector in room 12 does not turn on at all.")
    Select(d.find_element(By.ID, "category")).select_by_value("HARDWARE"); d.find_element(By.ID, "location").send_keys("Building A, Room 12")
    Select(d.find_element(By.ID, "priority")).select_by_value("HIGH"); click("createBtn")
    check("TC-07", "Valid ticket created with status OPEN", "/tickets/" in d.current_url and text("ticketStatus") == "OPEN" and text("ticketTitle") == title, text("ticketStatus")); shot("TC-07-ticket-created")
    tid = text("ticketId")
    # TC-08 invalid ticket (empty title)
    d.get(BASE + "/tickets/new"); click("createBtn")
    check("TC-08", "Empty ticket form rejected", len(d.find_elements(By.ID, "error")) == 1, text("error")); shot("TC-08-ticket-invalid")
    # TC-09 ticket appears in dashboard & search
    d.get(BASE + "/dashboard"); d.find_element(By.ID, "search").send_keys(title); click("searchBtn")
    check("TC-09", "Search finds the new ticket", "Tickets: 1" in text("ticketCount"), text("ticketCount")); shot("TC-09-search")
    # TC-10 workflow: admin assigns, tech starts + resolves, user closes
    logout(); login("admin", "Password123!"); d.get(BASE + f"/tickets/{tid}")
    Select(d.find_element(By.ID, "technicianId")).select_by_visible_text("tech_bob"); click("assignBtn")
    ok1 = text("ticketStatus") == "ASSIGNED" and text("ticketTechnician") == "tech_bob"; shot("TC-10a-assigned")
    logout(); login("tech_bob", "Password123!"); d.get(BASE + f"/tickets/{tid}")
    click("startBtn"); ok2 = text("ticketStatus") == "IN_PROGRESS"
    d.find_element(By.ID, "resolutionNotes").send_keys("Replaced the projector lamp."); click("resolveBtn")
    ok3 = text("ticketStatus") == "RESOLVED"; shot("TC-10b-resolved")
    logout(); login(uname, "Password123!"); d.get(BASE + f"/tickets/{tid}"); click("closeBtn")
    ok4 = text("ticketStatus") == "CLOSED"; shot("TC-10c-closed")
    check("TC-10", "Ticket workflow OPEN>ASSIGNED>IN_PROGRESS>RESOLVED>CLOSED", ok1 and ok2 and ok3 and ok4, f"{ok1},{ok2},{ok3},{ok4}")
    # TC-11 invalid action on a CLOSED ticket shows an error
    click("startBtn")
    check("TC-11", "Start Progress on a CLOSED ticket rejected", len(d.find_elements(By.ID, "error")) == 1, d.find_element(By.ID, "error").text); shot("TC-11-invalid-transition")
    # TC-12 access control: not logged in -> login
    logout(); d.get(BASE + "/dashboard")
    check("TC-12", "Dashboard requires login", d.current_url.endswith("/login"), d.current_url)
finally:
    d.quit()
p = sum(1 for r in results if r[2]); f = len(results) - p
print(f"\nTOTAL {len(results)}  PASS {p}  FAIL {f}")
sys.exit(1 if f else 0)
