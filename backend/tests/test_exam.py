"""
Backend Tests — Exam API tests.
"""

import pytest
from httpx import AsyncClient, ASGITransport
from app.main import app
import time


async def get_auth_token(client, role="student"):
    """Helper: register and return JWT token."""
    email = f"testuser_{int(time.time() * 1000)}@test.com"
    response = await client.post("/auth/register", json={
        "name": "Test User",
        "email": email,
        "password": "TestPass123",
        "role": role,
    })
    return response.json().get("access_token")


@pytest.fixture
async def client():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as c:
        yield c


@pytest.mark.asyncio
async def test_start_exam(client):
    """Test starting an exam session."""
    token = await get_auth_token(client)
    response = await client.post(
        "/exam/start",
        json={"exam_title": "Math Final Exam", "duration_minutes": 60},
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 201
    data = response.json()
    assert "exam" in data
    assert data["exam"]["status"] == "active"


@pytest.mark.asyncio
async def test_get_my_exams(client):
    """Test fetching student exam history."""
    token = await get_auth_token(client)
    response = await client.get(
        "/exam/my-exams",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 200
    assert "exams" in response.json()


@pytest.mark.asyncio
async def test_exam_requires_auth(client):
    """Test that exam endpoints require authentication."""
    response = await client.post("/exam/start", json={
        "exam_title": "Test", "duration_minutes": 30
    })
    assert response.status_code == 403


@pytest.mark.asyncio
async def test_end_exam(client):
    """Test ending an exam and generating a report."""
    token = await get_auth_token(client)

    # Start exam
    start_resp = await client.post(
        "/exam/start",
        json={"exam_title": "Test Exam", "duration_minutes": 30},
        headers={"Authorization": f"Bearer {token}"},
    )
    exam_id = start_resp.json()["exam"]["id"]

    # End exam
    end_resp = await client.post(
        "/exam/end",
        json={"exam_id": exam_id, "reason": "completed"},
        headers={"Authorization": f"Bearer {token}"},
    )
    assert end_resp.status_code == 200
    assert "report" in end_resp.json()
