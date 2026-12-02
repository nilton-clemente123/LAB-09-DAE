from rest_framework import serializers

from .models import Order, OrderItem


class OrderLineInputSerializer(serializers.Serializer):
    product_id = serializers.IntegerField(min_value=1, max_value=2**63 - 1)
    quantity = serializers.IntegerField(min_value=1, max_value=999)


class OrderInputSerializer(serializers.Serializer):
    items = OrderLineInputSerializer(many=True, allow_empty=False, max_length=50)

    def validate_items(self, lines):
        if len({line['product_id'] for line in lines}) != len(lines):
            raise serializers.ValidationError('Envía una sola línea por producto.')
        return lines


class OrderItemSerializer(serializers.ModelSerializer):
    product_id = serializers.IntegerField(read_only=True)
    product_name = serializers.CharField(source='product.name', read_only=True)
    subtotal = serializers.DecimalField(max_digits=13, decimal_places=2, read_only=True)

    class Meta:
        model = OrderItem
        fields = ('id', 'product_id', 'product_name', 'quantity', 'unit_price', 'subtotal')


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    status_label = serializers.CharField(source='get_status_display', read_only=True)

    class Meta:
        model = Order
        fields = ('id', 'created_at', 'status', 'status_label', 'total', 'items')