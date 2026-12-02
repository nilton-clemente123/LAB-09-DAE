from secrets import token_urlsafe

from django.contrib.auth import get_user_model
from django.test import override_settings
from rest_framework.test import APITestCase


@override_settings(CACHES={'default': {'BACKEND': 'django.core.cache.backends.dummy.DummyCache'}})
class AccountTests(APITestCase):
    def setUp(self):
        self.password = token_urlsafe(24)
        self.user = get_user_model().objects.create_user(
            username='account-customer', first_name='Cliente', password=self.password,
        )

    def test_login_identity_and_logout(self):
        response = self.client.post('/api/auth/login/', {
            'username': self.user.username, 'password': self.password,
        }, format='json')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.headers['Cache-Control'], 'no-store')
        self.assertEqual(response.data['user'], {
            'id': self.user.pk, 'username': self.user.username, 'first_name': 'Cliente',
            'last_name': '', 'is_staff': False,
        })
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {response.data["token"]}')
        self.assertEqual(self.client.get('/api/auth/me/').data, response.data['user'])
        self.assertEqual(self.client.post('/api/auth/logout/').status_code, 204)
        self.assertEqual(self.client.get('/api/auth/me/').status_code, 401)

    def test_bad_credentials_do_not_reveal_whether_the_account_exists(self):
        for username in (self.user.username, 'unknown-customer'):
            response = self.client.post('/api/auth/login/', {
                'username': username, 'password': token_urlsafe(24),
            }, format='json')
            self.assertEqual(response.status_code, 401)
            self.assertEqual(response.data, {'detail': 'Usuario o contraseña incorrectos.'})