from decimal import Decimal

from django.core.exceptions import ValidationError
from django.core.validators import FileExtensionValidator, MinValueValidator
from django.db import models


def validate_image_size(image):
    if image.size > 5 * 1024 * 1024:
        raise ValidationError('La imagen no puede superar los 5 MB.')


class Category(models.Model):
    name = models.CharField('nombre', max_length=100, unique=True)
    description = models.TextField('descripción', max_length=500)

    class Meta:
        ordering = ('name', 'id')
        verbose_name = 'categoría'
        verbose_name_plural = 'categorías'

    def __str__(self):
        return self.name


class Product(models.Model):
    category = models.ForeignKey(
        Category, on_delete=models.PROTECT, related_name='products',
        verbose_name='categoría',
    )
    name = models.CharField('nombre', max_length=120)
    description = models.TextField('descripción', max_length=1000)
    price = models.DecimalField(
        'precio', max_digits=10, decimal_places=2,
        validators=[MinValueValidator(Decimal('0.00'))],
    )
    stock = models.PositiveIntegerField('existencias')
    image = models.ImageField(
        'imagen', upload_to='products/', validators=[
            FileExtensionValidator(['png', 'jpg', 'jpeg', 'webp']),
            validate_image_size,
        ],
    )

    class Meta:
        ordering = ('name', 'id')
        verbose_name = 'producto'
        verbose_name_plural = 'productos'
        constraints = [
            models.CheckConstraint(
                condition=models.Q(price__gte=0),
                name='product_price_nonnegative',
            ),
        ]

    def __str__(self):
        return self.name