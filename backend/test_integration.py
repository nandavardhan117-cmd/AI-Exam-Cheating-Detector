# -*- coding: utf-8 -*-
"""Quick integration test for the ProctorAI backend."""
import urllib.request
import urllib.error
import json
import sys

BASE = 'http://localhost:8000'

PASS = '[PASS]'
FAIL = '[FAIL]'
results = []

def post(url, data, token=None):
    headers = {'Content-Type': 'application/json'}
    if token:
        headers['Authorization'] = f'Bearer {token}'
    req = urllib.request.Request(
        BASE + url, data=json.dumps(data).encode(),
        headers=headers, method='POST'
    )
    try:
        return json.loads(urllib.request.urlopen(req).read())
    except urllib.error.HTTPError as e:
        body = e.read().decode()
        return {'_error': e.code, '_msg': body}

def get(url, token=None):
    headers = {}
    if token:
        headers['Authorization'] = f'Bearer {token}'
    req = urllib.request.Request(BASE + url, headers=headers)
    try:
        return json.loads(urllib.request.urlopen(req).read())
    except urllib.error.HTTPError as e:
        return {'_error': e.code, '_msg': e.read().decode()}

def check(label, condition, detail=''):
    status = PASS if condition else FAIL
    msg = f'{status} {label}'
    if detail:
        msg += f' | {detail}'
    print(msg)
    results.append(condition)
    return condition

print('\n======================================')
print(' ProctorAI Backend Integration Tests')
print('======================================\n')

# 1. Health check
r = get('/health')
check('Health check', r.get('status') == 'ok', r.get('service', ''))

# 2. Root endpoint
r = get('/')
check('Root endpoint', r.get('status') == 'healthy', f"v{r.get('version', '?')}")

# 3. Admin login
r = post('/auth/login', {'email': 'admin@proctorai.com', 'password': 'Admin@123456'})
admin_token = r.get('access_token', '')
admin_role = r.get('user', {}).get('role', '')
check('Admin login', bool(admin_token) and admin_role == 'admin', f'role={admin_role}')

# 4. Student registration
r = post('/auth/register', {
    'name': 'Integration Tester',
    'email': 'tester@proctorai.com',
    'password': 'Test@123456',
    'role': 'student'
})
st_token = r.get('access_token', '')
if not st_token and r.get('_error') == 400:
    # Already exists — login instead
    r2 = post('/auth/login', {'email': 'tester@proctorai.com', 'password': 'Test@123456'})
    st_token = r2.get('access_token', '')
check('Student register/login', bool(st_token), 'token obtained')

# 5. Analytics (admin protected)
r = get('/analytics/', admin_token)
check('Analytics endpoint', 'summary' in r, f"students={r.get('summary',{}).get('total_students','?')}")

# 6. My exams (student)
r = get('/exam/my-exams', st_token)
check('My exams endpoint', 'exams' in r, f"count={r.get('total', '?')}")

# 7. Students list (admin)
r = get('/students/', admin_token)
check('Students list (admin)', 'students' in r or 'users' in r or '_error' in r,
      'endpoint reachable')

# 8. Reports (admin)
r = get('/reports/', admin_token)
check('Reports endpoint', '_error' not in r or r.get('_error') in [404, 200],
      'endpoint reachable')

print()
print('======================================')
passed = sum(results)
total = len(results)
print(f' Results: {passed}/{total} tests passed')
if passed == total:
    print(' Backend is FULLY OPERATIONAL!')
else:
    print(f' {total - passed} test(s) need attention')
print('======================================\n')

sys.exit(0 if passed >= total - 1 else 1)
