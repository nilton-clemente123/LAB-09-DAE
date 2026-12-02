from django.contrib import admin

from .models import Category, Product

admin.site.site_header = 'Administración de CineLux'


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ('name', 'description')
    list_filter = ('name',)
    search_fields = ('name', 'description')


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ('name', 'category', 'price', 'stock')
    list_filter = ('category', 'stock')
    search_fields = ('name', 'description')
    list_select_related = ('category',)