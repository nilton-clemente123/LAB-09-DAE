from decimal import Decimal
from io import BytesIO

from django.core.files.base import ContentFile
from django.core.management.base import BaseCommand
from django.db import transaction
from PIL import Image, ImageDraw

from catalog.models import Category, Product

CATEGORIES = {
    'Confitería': 'Snacks y bebidas para acompañar cada función.',
    'Entradas': 'Experiencias de cine para compartir o disfrutar a tu ritmo.',
    'Coleccionables': 'Recuerdos inspirados en el mundo del cine.',
}

PRODUCTS = (
    ('Popcorn clásico', 'Maíz recién preparado con un toque de sal.',
     'Confitería', '12.00', 40, 'popcorn'),
    ('Nachos con queso', 'Totopos crujientes y salsa de queso cremosa.',
     'Confitería', '15.50', 25, 'nachos'),
    ('Refresco de la casa', 'Bebida gasificada para disfrutar bien fría.',
     'Confitería', '9.00', 32, 'drink'),
    ('Entrada general', 'Acceso para una persona a una función regular.',
     'Entradas', '18.00', 80, 'ticket'),
    ('Entrada dúo', 'Dos accesos para compartir la próxima función.',
     'Entradas', '32.00', 35, 'duo'),
    ('Entrada premium', 'Acceso a la zona de asientos preferentes.',
     'Entradas', '28.50', 20, 'premium'),
    ('Taza CineLux', 'Taza de cerámica para tus maratones de cine.',
     'Coleccionables', '26.00', 12, 'mug'),
    ('Póster de colección', 'Ilustración decorativa inspirada en el cine clásico.',
     'Coleccionables', '20.00', 16, 'poster'),
)


def draw_ticket(draw, x, y, color, outline):
    draw.rounded_rectangle((x, y, x + 252, y + 115), 17, fill=color)
    draw.line((x + 190, y + 14, x + 190, y + 102), fill=outline, width=4)
    draw.rounded_rectangle((x + 26, y + 34, x + 161, y + 48), 7, fill=outline)
    draw.rounded_rectangle((x + 26, y + 62, x + 120, y + 72), 5, fill=outline)


def make_product_image(kind):
    warm, pink, gold = '#fff0d2', '#fb7185', '#fbbf24'
    cyan, ink, purple = '#67e8f9', '#111827', '#c4b5fd'
    palettes = {
        'popcorn': ('#381a32', pink), 'nachos': ('#4c2718', gold),
        'drink': ('#123343', cyan), 'ticket': ('#3b2229', pink),
        'duo': ('#292442', purple), 'premium': ('#3e311d', gold),
        'mug': ('#16353a', cyan), 'poster': ('#352644', purple),
    }
    background, accent = palettes[kind]
    image = Image.new('RGB', (640, 400), background)
    draw = ImageDraw.Draw(image)
    draw.rounded_rectangle((24, 24, 616, 376), 28, outline=accent, width=2)
    draw.ellipse((169, 49, 471, 351), outline=accent, width=2)
    draw.ellipse((197, 77, 443, 323), outline=accent, width=1)
    for x, y in ((105, 106), (545, 130), (115, 272), (530, 287)):
        draw.line((x - 9, y, x + 9, y), fill=accent, width=3)
        draw.line((x, y - 9, x, y + 9), fill=accent, width=3)

    if kind == 'popcorn':
        for x, y in ((250, 141), (293, 130), (334, 123), (376, 139), (357, 162), (273, 163)):
            draw.ellipse((x - 21, y - 17, x + 21, y + 21), fill=warm)
        draw.polygon([(230, 164), (410, 164), (385, 302), (255, 302)], fill=pink)
        draw.polygon([(267, 164), (292, 164), (302, 302), (279, 302)], fill=warm)
        draw.polygon([(347, 164), (372, 164), (361, 302), (338, 302)], fill=warm)
    elif kind == 'nachos':
        draw.ellipse((215, 252, 425, 290), fill=warm)
        for points in (
            [(235, 241), (273, 141), (333, 241)],
            [(294, 235), (351, 121), (402, 235)],
            [(250, 257), (329, 158), (359, 257)],
        ):
            draw.polygon(points, fill=gold, outline='#f97316', width=5)
        draw.rounded_rectangle((217, 247, 423, 272), 10, fill=warm)
    elif kind == 'drink':
        draw.line((341, 153, 361, 101, 395, 101), fill=warm, width=12)
        draw.polygon([(251, 155), (389, 155), (368, 300), (272, 300)], fill=cyan)
        draw.rounded_rectangle((239, 145, 401, 168), 9, fill=warm)
        draw.ellipse((292, 194, 348, 250), fill=ink)
        draw.polygon([(315, 208), (315, 236), (338, 222)], fill=cyan)
    elif kind in ('ticket', 'duo', 'premium'):
        if kind == 'duo':
            draw_ticket(draw, 191, 119, warm, background)
            draw_ticket(draw, 217, 166, accent, background)
        else:
            draw_ticket(draw, 194, 144, accent, background)
            if kind == 'premium':
                draw.polygon([
                    (419, 176), (427, 193), (446, 193), (431, 205), (437, 224),
                    (419, 213), (403, 224), (407, 205), (393, 193), (412, 193),
                ], fill=ink)
    elif kind == 'mug':
        draw.ellipse((341, 150, 423, 241), outline=warm, width=18)
        draw.rounded_rectangle((224, 134, 371, 282), 22, fill=cyan)
        draw.ellipse((268, 169, 329, 230), fill=ink)
        draw.polygon([(292, 182), (292, 217), (319, 200)], fill=cyan)
    else:
        draw.rounded_rectangle((230, 91, 410, 309), 13, fill=purple)
        draw.rectangle((250, 113, 390, 249), fill=ink)
        draw.ellipse((318, 129, 365, 176), fill=gold)
        draw.polygon([(252, 248), (297, 161), (347, 248)], fill=pink)
        draw.polygon([(313, 248), (351, 190), (387, 248)], fill=cyan)
        draw.rounded_rectangle((268, 268, 373, 283), 7, fill=ink)

    buffer = BytesIO()
    image.save(buffer, format='PNG', optimize=True)
    return ContentFile(buffer.getvalue(), name=f'{kind}.png')


class Command(BaseCommand):
    help = 'Populate the demo store with three categories and eight illustrated products.'

    @transaction.atomic
    def handle(self, *args, **options):
        categories = {
            name: Category.objects.get_or_create(
                name=name, defaults={'description': description},
            )[0]
            for name, description in CATEGORIES.items()
        }
        created = 0
        for name, description, category, price, stock, artwork in PRODUCTS:
            if Product.objects.filter(name=name, category=categories[category]).exists():
                continue
            product = Product(
                name=name, description=description, category=categories[category],
                price=Decimal(price), stock=stock, image=make_product_image(artwork),
            )
            product.save()
            created += 1

        self.stdout.write(self.style.SUCCESS(
            f'Catálogo listo: {Category.objects.count()} categorías, '
            f'{Product.objects.count()} productos ({created} nuevos).',
        ))