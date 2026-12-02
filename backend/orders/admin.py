from django.contrib import admin

from .models import Order, OrderItem


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    fields = readonly_fields = ('product', 'quantity', 'unit_price')
    extra = 0
    can_delete = False

    def has_add_permission(self, request, obj=None):
        return False


class ReadOnlyOrderAdmin(admin.ModelAdmin):
    def has_add_permission(self, request):
        return False

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(Order)
class OrderAdmin(ReadOnlyOrderAdmin):
    list_display = ('id', 'user', 'created_at', 'status', 'total')
    list_filter = ('status', 'created_at')
    list_select_related = ('user',)
    fields = readonly_fields = ('user', 'created_at', 'status', 'total')
    search_fields = ('user__username',)
    inlines = (OrderItemInline,)


@admin.register(OrderItem)
class OrderItemAdmin(ReadOnlyOrderAdmin):
    list_display = ('order', 'product', 'quantity', 'unit_price')
    list_select_related = ('order', 'product')
    fields = readonly_fields = ('order', 'product', 'quantity', 'unit_price')