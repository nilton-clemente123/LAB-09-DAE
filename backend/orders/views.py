from django.db import OperationalError
from django.db.models import Prefetch
from rest_framework import mixins, status, viewsets
from rest_framework.authentication import TokenAuthentication
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .models import Order, OrderItem
from .serializers import OrderInputSerializer, OrderSerializer
from .services import place_order


class OrderViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin,
                   mixins.CreateModelMixin, viewsets.GenericViewSet):
    authentication_classes = [TokenAuthentication]
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        if not self.request.user.is_authenticated:
            return Order.objects.none()
        return Order.objects.filter(user=self.request.user).prefetch_related(
            Prefetch('items', queryset=OrderItem.objects.select_related('product')),
        )

    def get_serializer_class(self):
        return OrderInputSerializer if self.action == 'create' else OrderSerializer

    def create(self, request, *args, **kwargs):
        data = self.get_serializer(data=request.data)
        data.is_valid(raise_exception=True)
        try:
            order = place_order(request.user, data.validated_data['items'])
        except OperationalError as error:
            if 'database is locked' not in str(error).lower():
                raise
            return Response(
                {'detail': 'El inventario está ocupado. Vuelve a intentar en unos segundos.'},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )
        order = self.get_queryset().get(pk=order.pk)
        return Response(OrderSerializer(order).data, status=status.HTTP_201_CREATED)