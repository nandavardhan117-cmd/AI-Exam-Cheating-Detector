"""
Backend Tests — Authentication API tests.
Run with: pytest tests/ -v
"""

import pytest
from httpx import AsyncClient, ASGITransport
from app.main import app


@pytest.fixture
async def client():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as c:
        yield c


@pytest.mark.asyncio
async def test_health_check(client):
    """Test the health check endpoint."""
    response = await client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


@pytest.mark.asyncio
async def test_register_user(client):
    """Test user registration."""
    import time
    response = await client.post("/auth/register", json={
        "name": "Test Student",
        "email": f"student_{int(time.time())}@test.com",
        "password": "TestPass123",
        "role": "student",
    })
    assert response.status_code == 201
    data = response.json()
    assert "access_token" in data
    assert data["user"]["role"] == "student"


@pytest.mark.asyncio
async def test_register_duplicate_email(client):
    """Test duplicate email registration is rejected."""
    email = "duplicate@test.com"
    await client.post("/auth/register", json={
        "name": "First User", "email": email, "password": "TestPass123", "role": "student"
    })
    response = await client.post("/auth/register", json={
        "name": "Second User", "email": email, "password": "TestPass123", "role": "student"
    })
    assert response.status_code == 400


@pytest.mark.asyncio
async def test_login_success(client):
    """Test successful login."""
    import time
    email = f"login_{int(time.time())}@test.com"
    await client.post("/auth/register", json={
        "name": "Login Test", "email": email, "password": "TestPass123", "role": "student"
    })
    response = await client.post("/auth/login", json={
        "email": email, "password": "TestPass123"
    })
    assert response.status_code == 200
    assert "access_token" in response.json()


@pytest.mark.asyncio
async def test_login_wrong_password(client):
    """Test login with wrong password."""
    response = await client.post("/auth/login", json={
        "email": "nonexistent@test.com", "password": "wrongpassword"
    })
    assert response.status_code == 401


@pytest.mark.asyncio
async def test_protected_route_no_token(client):
    """Test that protected routes require authentication."""
    response = await client.get("/exam/my-exams")
    assert response.status_code == 403
