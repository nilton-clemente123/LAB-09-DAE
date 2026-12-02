from decimal import Decimal

from django.contrib import admin
from django.contrib.auth import get_user_model
from django.test import override_settings
from rest_framework.authtoken.models import Token
from rest_framework.test import APITestCase

from catalog.models import Category, Product

from .admin import OrderItemInline
from .models import Order, OrderItem


class OrderTests(APITestCase):
    def setUp(self):
        self.a = get_user_model().objects.create_user(username='customer-a')
        self.b = get_user_model().objects.create_user(username='customer-b')
        self.category = Category.objects.create(name='Tickets', description='Cinema access')
        self.product = self.make_product('Última unidad', 1)

    def make_product(self, name, stock):
        return Product.objects.create(
            category=self.category, name=name, description='Demo',
            price=Decimal('12.90'), stock=stock, image='products/demo.png',
        )

    def identify(self, user):
        token, _ = Token.objects.get_or_create(user=user)
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {token.key}')

    def create_order(self, *lines, **extra):
        return self.client.post('/api/orders/', {
            **extra, 'items': [{'product_id': product.pk, 'quantity': qty} for product, qty in lines],
        }, format='json')

    def test_last_unit_and_order_visibility(self):
        self.identify(self.a)
        first = self.create_order((self.product, 1), total='0.01', status='paid', user=self.b.pk)
        self.assertEqual(first.status_code, 201)
        self.assertEqual(first.data['status'], 'pending')
        self.assertEqual(first.data['total'], '12.90')
        self.assertEqual(first.data['items'][0]['unit_price'], '12.90')
        self.assertEqual(first.data['items'][0]['subtotal'], '12.90')
        self.assertEqual(Order.objects.get().user, self.a)
        self.assertEqual(len(self.client.get('/api/orders/').data), 1)
        self.identify(self.b)
        second = self.create_order((self.product, 1))
        self.assertEqual(second.status_code, 409)
        self.assertEqual(second.data['available'], 0)
        self.assertEqual(second.data['product_id'], self.product.pk)
        self.assertEqual(self.client.get('/api/orders/').data, [])
        self.assertEqual(self.client.get(f'/api/orders/{first.data["id"]}/').status_code, 404)
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock, 0)
        self.assertEqual(Order.objects.count(), 1)

    def test_a_stock_conflict_rolls_back_other_lines(self):
        available = self.product
        unavailable = self.make_product('Agotado', 0)
        self.identify(self.a)
        self.assertEqual(self.create_order((available, 1), (unavailable, 1)).status_code, 409)
        available.refresh_from_db()
        self.assertEqual(available.stock, 1)
        self.assertFalse(Order.objects.exists())
        self.assertFalse(OrderItem.objects.exists())

    def test_order_retains_purchase_price_after_catalog_edit(self):
        product = self.make_product('Combo', 5)
        self.identify(self.a)
        created = self.create_order((product, 3))
        self.assertEqual(created.status_code, 201)
        self.assertEqual(created.data['total'], '38.70')
        Product.objects.filter(pk=product.pk).update(price=Decimal('22.00'))
        detail = self.client.get(f'/api/orders/{created.data["id"]}/')
        self.assertEqual(detail.data['items'][0]['unit_price'], '12.90')
        self.assertEqual(detail.data['total'], '38.70')
        self.a.is_staff = True
        self.a.save(update_fields=('is_staff',))
        self.assertEqual(self.client.delete(f'/api/products/{product.pk}/').status_code, 409)

    def test_rejects_anonymous_and_invalid_orders(self):
        self.assertEqual(self.client.get('/api/orders/').status_code, 401)
        self.assertEqual(self.create_order((self.product, 1)).status_code, 401)
        self.identify(self.a)
        for lines in ((), ((self.product, 0),), ((self.product, 1), (self.product, 1))):
            self.assertEqual(self.create_order(*lines).status_code, 400)
        self.assertFalse(Order.objects.exists())

    @override_settings(CORS_ALLOWED_ORIGINS=['http://localhost:5173'])
    def test_cors_allows_token_and_admin_displays_lines(self):
        response = self.client.options('/api/orders/', headers={
            'origin': 'http://localhost:5173', 'access-control-request-method': 'POST',
            'access-control-request-headers': 'authorization,content-type',
        })
        self.assertIn('authorization', response.headers['Access-Control-Allow-Headers'])
        self.assertTrue(admin.site.is_registered(OrderItem))
        self.assertIn(OrderItemInline, admin.site.get_model_admin(Order).inlines)