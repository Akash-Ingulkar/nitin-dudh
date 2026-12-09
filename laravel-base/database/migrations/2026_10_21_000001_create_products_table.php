<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('products', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('category', 50)->default('Milk');
            $table->string('description', 500)->nullable();
            $table->decimal('price', 10, 2);
            $table->decimal('mrp', 10, 2)->nullable();      // optional original price, shown struck-through
            $table->string('unit', 30);                      // e.g. "1 Litre", "500 g"
            $table->string('image')->nullable();             // path on the public disk
            $table->boolean('is_available')->default(true);
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();

            $table->index(['is_available', 'sort_order']);
        });

        // Starter dairy catalogue so the landing page is never empty — admin can edit prices
        $now = now();
        $products = [
            ['Cow Milk',         'Milk',    'Fresh, pure cow milk delivered every morning.',            50,  null, '1 Litre'],
            ['Buffalo Milk',     'Milk',    'Thick, creamy buffalo milk rich in fat.',                  70,  null, '1 Litre'],
            ['Fresh Curd (Dahi)', 'Curd',   'Thick set curd made from pure milk.',                      40,  null, '500 g'],
            ['Buttermilk (Taak)', 'Drinks', 'Refreshing spiced buttermilk.',                            20,  null, '500 ml'],
            ['Sweet Lassi',      'Drinks',  'Chilled creamy lassi.',                                    30,  null, '250 ml'],
            ['Fresh Paneer',     'Paneer',  'Soft, fresh paneer made daily.',                           100, 110,  '250 g'],
            ['White Butter',     'Butter',  'Homemade white butter (loni).',                            120, null, '250 g'],
            ['Pure Cow Ghee',    'Ghee',    'Traditional desi cow ghee.',                               350, 380,  '500 ml'],
            ['Shrikhand',        'Sweets',  'Rich kesar-elaichi shrikhand.',                            90,  null, '250 g'],
            ['Khoa (Mawa)',      'Sweets',  'Fresh khoa for sweets and desserts.',                      160, null, '500 g'],
        ];
        DB::table('products')->insert(array_map(fn ($p, $i) => [
            'name' => $p[0], 'category' => $p[1], 'description' => $p[2],
            'price' => $p[3], 'mrp' => $p[4], 'unit' => $p[5],
            'is_available' => true, 'sort_order' => $i + 1,
            'created_at' => $now, 'updated_at' => $now,
        ], $products, array_keys($products)));
    }

    public function down(): void
    {
        Schema::dropIfExists('products');
    }
};
