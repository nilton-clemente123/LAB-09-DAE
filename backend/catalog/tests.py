from io import StringIO
from pathlib import Path
from tempfile import TemporaryDirectory

from django.contrib import admin
from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.management import call_command
from django.test import override_settings
from rest_framework.authtoken.models import Token
from rest_framework.test import APITestCase

from .management.commands.seed_catalog import make_product_image
from .models import Category, Product


class CatalogTests(APITestCase):
    def setUp(self):
        media = self.enterContext(TemporaryDirectory())
        self.enterContext(override_settings(MEDIA_ROOT=media))
        self.category = Category.objects.create(
            name='Entradas de prueba', description='Acceso al cine.',
        )
        staff = get_user_model().objects.create_user(username='catalog-staff', is_staff=True)
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {Token.objects.create(user=staff).key}')

    def product_fields(self):
        return {
            'name': 'Entrada especial', 'description': 'Acceso individual.',
            'price': '22.50', 'stock': 15, 'category_id': self.category.pk,
            'image': SimpleUploadedFile(
                'ticket.png', make_product_image('ticket').read(), 'image/png',
            ),
        }

    def test_product_crud_returns_a_nested_category(self):
        created = self.client.post('/api/products/', self.product_fields(), format='multipart')
        self.assertEqual(created.status_code, 201, created.data)
        self.assertEqual(created.data['category'], {
            'id': self.category.pk, 'name': 'Entradas de prueba',
            'description': 'Acceso al cine.',
        })
        self.assertNotIn('category_id', created.data)
        self.assertTrue(Path(Product.objects.get().image.path).is_file())

        listed = self.client.get('/api/products/')
        self.assertEqual(listed.status_code, 200)
        self.assertEqual(listed.data[0], created.data)
        url = f'/api/products/{created.data["id"]}/'
        self.assertEqual(self.client.get(url).data, created.data)

        updated = self.client.patch(url, {'price': '19.00', 'stock': 0}, format='json')
        self.assertEqual(updated.status_code, 200)
        self.assertEqual(updated.data['price'], '19.00')
        self.assertEqual(updated.data['stock'], 0)
        self.assertEqual(updated.data['image'], created.data['image'])
        self.assertEqual(self.client.delete(url).status_code, 204)
        self.assertEqual(self.client.get(url).status_code, 404)

    def test_category_crud_and_protection(self):
        collection = '/api/categories/'
        self.assertEqual(self.client.get(collection).data[0]['id'], self.category.pk)
        created = self.client.post(collection, {
            'name': 'Otra categoría', 'description': 'Descripción inicial.',
        }, format='json')
        self.assertEqual(created.status_code, 201)
        url = f'{collection}{created.data["id"]}/'
        self.assertEqual(self.client.get(url).data, created.data)
        updated = self.client.patch(url, {'description': 'Nueva descripción.'}, format='json')
        self.assertEqual(updated.status_code, 200)
        self.assertEqual(updated.data['description'], 'Nueva descripción.')
        self.assertEqual(self.client.delete(url).status_code, 204)
        self.client.post('/api/products/', self.product_fields(), format='multipart')
        protected_url = f'{collection}{self.category.pk}/'
        self.assertEqual(self.client.delete(protected_url).status_code, 409)

    def test_invalid_image_price_stock_and_category_are_rejected(self):
        fields = self.product_fields()
        fields.update({
            'price': '-1.00', 'stock': -2, 'category_id': 9999,
            'image': SimpleUploadedFile('wrong.png', b'not an image', 'image/png'),
        })
        response = self.client.post('/api/products/', fields, format='multipart')
        self.assertEqual(response.status_code, 400)
        self.assertEqual(set(response.data), {'price', 'stock', 'category_id', 'image'})
        self.assertFalse(Product.objects.exists())

    def test_seed_creates_three_categories_and_eight_valid_images_once(self):
        self.category.delete()
        for _ in range(2):
            call_command('seed_catalog', stdout=StringIO())
        self.assertEqual(Category.objects.count(), 3)
        self.assertEqual(Product.objects.count(), 8)
        for product in Product.objects.all():
            product.full_clean()
            self.assertTrue(Path(product.image.path).is_file())

    @override_settings(CORS_ALLOWED_ORIGINS=['http://localhost:5173'])
    def test_cors_and_admin_registration(self):
        self.assertTrue(admin.site.is_registered(Category))
        self.assertTrue(admin.site.is_registered(Product))
        response = self.client.options('/api/products/', headers={
            'origin': 'http://localhost:5173', 'access-control-request-method': 'POST',
        })
        self.assertEqual(
            response.headers.get('access-control-allow-origin'),
            'http://localhost:5173',
        )
        self.assertNotIn('access-control-allow-origin', self.client.get(
            '/api/products/', headers={'origin': 'http://localhost:9999'},
        ).headers)

    def test_catalog_is_public_but_stock_and_prices_are_not_publicly_writable(self):
        self.client.credentials()
        self.assertEqual(self.client.get('/api/products/').status_code, 200)
        self.assertEqual(self.client.post('/api/products/', {}).status_code, 401)
        customer = get_user_model().objects.create_user(username='catalog-customer')
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {Token.objects.create(user=customer).key}')
        self.assertEqual(self.client.patch('/api/products/1/', {'stock': 900}).status_code, 403)