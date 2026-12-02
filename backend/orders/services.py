from decimal import Decimal

from django.db import transaction
from django.db.models import F
from rest_framework.exceptions import APIException

from catalog.models import Product

from .models import Order, OrderItem


class StockConflict(APIException):
    status_code = 409

    def __init__(self, product_id, product):
        message = (
            f'«{product.name}» solo tiene {product.stock} unidades disponibles.'
            if product else 'Uno de los productos ya no está disponible.'
        )
        super().__init__(message)
        self.detail = {
            'detail': message,
            'product_id': product_id,
            'available': product.stock if product else 0,
        }


@transaction.atomic
def place_order(user, lines):
    items = []
    total = Decimal('0.00')
    for line in sorted(lines, key=lambda item: item['product_id']):
        product_id, quantity = line['product_id'], line['quantity']
        # The conditional write takes the lock before we read the current price.
        updated = Product.objects.filter(pk=product_id, stock__gte=quantity).update(
            stock=F('stock') - quantity,
        )
        product = Product.objects.filter(pk=product_id).only('name', 'price', 'stock').first()
        if not updated:
            raise StockConflict(product_id, product)
        items.append(OrderItem(product=product, unit_price=product.price, quantity=quantity))
        total += product.price * quantity

    order = Order.objects.create(user=user, total=total)
    for item in items:
        item.order = order
    OrderItem.objects.bulk_create(items)
    return order