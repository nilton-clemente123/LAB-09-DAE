from django.conf import settings
from django.db import models


class Order(models.Model):
    class Status(models.TextChoices):
        PENDING = 'pending', 'Pendiente de pago'

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name='orders',
        verbose_name='usuario',
    )
    created_at = models.DateTimeField('fecha', auto_now_add=True)
    status = models.CharField(
        'estado', max_length=16, choices=Status.choices, default=Status.PENDING,
    )
    total = models.DecimalField('total', max_digits=16, decimal_places=2)

    class Meta:
        ordering = ('-created_at', '-id')
        verbose_name = 'pedido'
        verbose_name_plural = 'pedidos'

    def __str__(self):
        return f'Pedido #{self.pk}'


class OrderItem(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name='items')
    product = models.ForeignKey(
        'catalog.Product', on_delete=models.PROTECT, verbose_name='producto',
    )
    quantity = models.PositiveIntegerField('cantidad')
    unit_price = models.DecimalField('precio al comprar', max_digits=10, decimal_places=2)

    class Meta:
        ordering = ('id',)
        verbose_name = 'línea del pedido'
        verbose_name_plural = 'líneas del pedido'
        constraints = [
            models.CheckConstraint(
                condition=models.Q(quantity__gt=0), name='orderitem_quantity_positive',
            ),
            models.CheckConstraint(
                condition=models.Q(unit_price__gte=0), name='orderitem_price_nonnegative',
            ),
            models.UniqueConstraint(fields=('order', 'product'), name='orderitem_unique_product'),
        ]

    @property
    def subtotal(self):
        return self.quantity * self.unit_price

    def __str__(self):
        return f'{self.product} × {self.quantity}'