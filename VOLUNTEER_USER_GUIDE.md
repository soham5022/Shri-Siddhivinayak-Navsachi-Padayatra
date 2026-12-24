# Volunteer Portal User Guide — Shri Siddhivinayak Navsachi Padayatra

**Intended Audience:** Authorized **Volunteers (`volunteer`)** stationed along Padayatra checkpoints or check-in counters.

> [!NOTE]
> The Digital Pass helps organize check-in and seva coordination — it never restricts any devotee from peaceful religious participation or Shri Siddhivinayak darshan.

---

## 1. Signing In on Mobile

1. Open your event portal **`/login`** on Chrome or Safari (over **HTTPS** for live camera access).
2. Sign in using the email and password provided by the Apna Foundation administrator.
3. You are automatically routed to **`/volunteer`**. Toggle **मराठी / EN** anytime at the top right.

---

## 2. Scanning Devotee Passes

The **`/volunteer`** scanner defaults to your phone's **rear camera**:

1. Grant camera permission when prompted (`Allow`).
2. Hold the devotee's phone screen or printed A5 PDF pass steady so the QR square fills the viewfinder frame.
3. **If camera scanning is blocked or glare is heavy:**
   - Upload a screenshot/photo of the QR pass below the viewfinder, **OR**
   - Switch to the **Registration ID** tab (`SSNP-2027-XXXXXX`) and tap **Verify Pass**.

---

## 3. Recording Attendance, Badges & Coupons

After scanning or verifying a valid active pass:

1. Check the minimal participant verification card:
   - Participant **Full Name**
   - **Registration ID**
   - **Status** (`Confirmed & Active Pass` vs `Cancelled / Revoked`)
2. Tap **Record Check-In** — attendance is saved atomically with your checkpoint tag.
3. If enabled for this edition, tap **Mark Badge Distributed** and/or **Mark Coupon Distributed**.
4. Tap **Scan Next Pass** to reactivate the camera immediately for the next devotee.

> [!IMPORTANT]
> **Built-In Duplicate & Security Guards:**
> - **Duplicate check-in / repeated distribution** is blocked automatically at the database layer.
> - **`TEST-` Sandbox passes** (`TEST PASS — NOT VALID FOR ENTRY`) are strictly rejected with a clear warning on live volunteer scanners.
> - Volunteers cannot view personal phone numbers/addresses, export spreadsheets, delete participants, or modify event settings.

---

## 4. Network Loss & Offline Behavior

- Always verify a green online connection before tapping **Record Check-In**; volunteer attendance actions require live database confirmation so duplicate scans across separate checkpoints never happen offline.
- If a network timeout alert appears, wait 2–3 seconds and tap **Verify Pass** again rather than letting multiple volunteers scan the same pass concurrently.
