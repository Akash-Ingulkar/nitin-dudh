<?php

namespace App\Http\Controllers;

use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class ProductController extends Controller
{
    /** Public: available products for the landing page */
    public function publicIndex(): JsonResponse
    {
        return response()->json(Product::where('is_available', true)->ordered()->get());
    }

    /** Admin: all products */
    public function index(): JsonResponse
    {
        return response()->json(Product::ordered()->get());
    }

    /** Admin: create a product (multipart, optional image) */
    public function store(Request $request): JsonResponse
    {
        $data = $this->validated($request);

        if ($request->hasFile('image')) {
            $data['image'] = $request->file('image')->store('products', 'public');
        } elseif ($request->filled('image_url')) {
            $data['image'] = $request->image_url;
        }

        $product = Product::create($data);

        return response()->json(['message' => 'Product added.', 'product' => $product], 201);
    }

    /** Admin: update a product. Sent as POST so multipart uploads work. */
    public function update(Request $request, Product $product): JsonResponse
    {
        $data = $this->validated($request);

        if ($request->hasFile('image')) {
            $this->deleteStoredImage($product);
            $data['image'] = $request->file('image')->store('products', 'public');
        } elseif ($request->filled('image_url')) {
            if ($request->image_url !== $product->image) $this->deleteStoredImage($product);
            $data['image'] = $request->image_url;
        } elseif ($request->boolean('remove_image') && $product->image) {
            $this->deleteStoredImage($product);
            $data['image'] = null;
        }

        $product->update($data);

        return response()->json(['message' => 'Product updated.', 'product' => $product]);
    }

    /** Admin: delete a product and its image */
    public function destroy(Product $product): JsonResponse
    {
        $this->deleteStoredImage($product);
        $product->delete();

        return response()->json(['message' => 'Product deleted.']);
    }

    /** `image` holds either an uploaded file path or an external photo link — only files are deleted */
    private function deleteStoredImage(Product $product): void
    {
        if ($product->image && !preg_match('#^https?://#i', $product->image)) {
            Storage::disk('public')->delete($product->image);
        }
    }

    private function validated(Request $request): array
    {
        $data = $request->validate([
            'name'         => 'required|string|max:255',
            'category'     => 'required|string|max:50',
            'description'  => 'nullable|string|max:500',
            'price'        => 'required|numeric|min:0',
            'mrp'          => 'nullable|numeric|min:0',
            'unit'         => 'required|string|max:30',
            'is_available' => 'nullable|boolean',
            'sort_order'   => 'nullable|integer|min:0',
            'image'        => 'nullable|image|max:5120',
            'image_url'    => ['nullable', 'url', 'max:1000', 'regex:/^https?:\/\//i'],
        ]);
        unset($data['image'], $data['image_url']);
        $data['is_available'] = $request->boolean('is_available', true);
        $data['sort_order']   = (int) ($data['sort_order'] ?? 0);
        $data['mrp']          = $data['mrp'] ?? null;

        return $data;
    }
}
