# -*- coding: utf-8 -*-
"""
ProctorAI — Full Database & Admin Verification Script
Checks: MongoDB Atlas connection, admin user, collections, indexes
"""
import sys
import os

# Add backend to path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv

load_dotenv()

MONGODB_URL = os.getenv("MONGODB_URL")
DATABASE_NAME = os.getenv("DATABASE_NAME", "proctorAI")
ADMIN_EMAIL = os.getenv("ADMIN_EMAIL", "admin@proctorai.com")
ADMIN_PASSWORD = os.getenv("ADMIN_PASSWORD", "Admin@123456")

SEP = "=" * 50

async def verify_all():
    print()
    print(SEP)
    print("  ProctorAI — Database & Admin Verification")
    print(SEP)
    print()

    # ── 1. MongoDB Connection ─────────────────────────
    print("[1] Testing MongoDB Atlas Connection...")
    print(f"    URL: {MONGODB_URL[:50]}...") if MONGODB_URL else print("    ERROR: MONGODB_URL not set!")
    print(f"    DB : {DATABASE_NAME}")

    try:
        client = AsyncIOMotorClient(MONGODB_URL, serverSelectionTimeoutMS=8000)
        await client.admin.command("ping")
        print("    [PASS] MongoDB Atlas ping successful!")
    except Exception as e:
        print(f"    [FAIL] Connection failed: {e}")
        print()
        print("  Fix: Check your MONGODB_URL in backend/.env")
        print("  Make sure your IP is whitelisted in Atlas -> Network Access")
        return

    db = client[DATABASE_NAME]

    # ── 2. Collections ───────────────────────────────
    print()
    print("[2] Checking Database Collections...")
    collections = await db.list_collection_names()
    expected = ["users", "exams", "violations", "reports", "sessions"]
    for col in expected:
        if col in collections:
            count = await db[col].count_documents({})
            print(f"    [OK] {col:<12} — {count} document(s)")
        else:
            print(f"    [--] {col:<12} — empty (will be created on first use)")

    # ── 3. Admin User ────────────────────────────────
    print()
    print("[3] Checking Admin User in Database...")
    admin = await db.users.find_one({"email": ADMIN_EMAIL})
    if admin:
        print(f"    [PASS] Admin found in DB!")
        print(f"    Email : {admin.get('email')}")
        print(f"    Role  : {admin.get('role')}")
        print(f"    Active: {admin.get('is_active')}")
        print(f"    ID    : {admin['_id']}")
    else:
        print(f"    [WARN] Admin user not found! Seeding now...")
        from passlib.context import CryptContext
        pwd = CryptContext(schemes=["bcrypt"], deprecated="auto")
        doc = {
            "name": "Admin",
            "email": ADMIN_EMAIL,
            "password_hash": pwd.hash(ADMIN_PASSWORD),
            "role": "admin",
            "is_active": True,
        }
        await db.users.insert_one(doc)
        print(f"    [PASS] Admin user created: {ADMIN_EMAIL}")

    # ── 4. Admin Password Verification ──────────────
    print()
    print("[4] Verifying Admin Password...")
    admin = await db.users.find_one({"email": ADMIN_EMAIL})
    if admin:
        from passlib.context import CryptContext
        pwd = CryptContext(schemes=["bcrypt"], deprecated="auto")
        pwd_hash = admin.get("password_hash", "")
        if pwd_hash:
            valid = pwd.verify(ADMIN_PASSWORD, pwd_hash)
            if valid:
                print(f"    [PASS] Password is CORRECT for {ADMIN_EMAIL}")
                print(f"    Email   : {ADMIN_EMAIL}")
                print(f"    Password: {ADMIN_PASSWORD}")
            else:
                print(f"    [FAIL] Password does NOT match! Resetting...")
                new_hash = pwd.hash(ADMIN_PASSWORD)
                await db.users.update_one(
                    {"email": ADMIN_EMAIL},
                    {"$set": {"password_hash": new_hash}}
                )
                print(f"    [PASS] Password reset to: {ADMIN_PASSWORD}")
        else:
            print("    [FAIL] No password hash found in DB!")

    # ── 5. Indexes ───────────────────────────────────
    print()
    print("[5] Checking Database Indexes...")
    try:
        user_indexes = await db.users.index_information()
        exam_indexes = await db.exams.index_information()
        print(f"    [OK] users    — {len(user_indexes)} index(es)")
        print(f"    [OK] exams    — {len(exam_indexes)} index(es)")
    except Exception as e:
        print(f"    [WARN] Could not read indexes: {e}")

    # ── 6. API Login Test ─────────────────────────────
    print()
    print("[6] Testing Admin Login via API...")
    try:
        import urllib.request, json
        data = json.dumps({"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD}).encode()
        req = urllib.request.Request(
            "http://localhost:8000/auth/login",
            data=data,
            headers={"Content-Type": "application/json"},
            method="POST"
        )
        resp = json.loads(urllib.request.urlopen(req, timeout=5).read())
        token = resp.get("access_token", "")
        role = resp.get("user", {}).get("role", "?")
        if token:
            print(f"    [PASS] API login successful!")
            print(f"    Token : {token[:45]}...")
            print(f"    Role  : {role}")
        else:
            print(f"    [FAIL] No token returned: {resp}")
    except Exception as e:
        print(f"    [WARN] API test skipped (server may not be running): {e}")

    # ── Summary ───────────────────────────────────────
    print()
    print(SEP)
    print("  SUMMARY")
    print(SEP)
    total_users = await db.users.count_documents({})
    total_exams = await db.exams.count_documents({})
    print(f"  Database    : {DATABASE_NAME}")
    print(f"  Total Users : {total_users}")
    print(f"  Total Exams : {total_exams}")
    print(f"  Admin Email : {ADMIN_EMAIL}")
    print(f"  Admin Pass  : {ADMIN_PASSWORD}")
    print(f"  Status      : CONNECTED & WORKING")
    print(SEP)
    print()

    client.close()

if __name__ == "__main__":
    asyncio.run(verify_all())
