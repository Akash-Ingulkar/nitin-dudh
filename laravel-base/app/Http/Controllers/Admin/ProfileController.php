<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\BrandingController;
use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\SystemSetting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;

/** Admin's own profile (name, phone, email, password) plus brand settings (logo, favicon, WhatsApp order number). */
class ProfileController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        $u = $request->user();
        return response()->json([
            'user'     => ['id' => $u->id, 'name' => $u->name, 'phone' => $u->phone, 'email' => $u->email],
            'branding' => BrandingController::data() + [
                'whatsapp_order_number' => SystemSetting::get('whatsapp_order_number') ?: '', // empty = use admin phone
            ],
        ]);
    }

    public function update(Request $request): JsonResponse
    {
        $user = $request->user();
        $request->validate([
            'name'                  => 'required|string|max:255',
            'phone'                 => 'required|digits:10|unique:users,phone,' . $user->id,
            'email'                 => 'nullable|email|max:255|unique:users,email,' . $user->id,
            'whatsapp_order_number' => ['nullable', 'regex:/^\+?[0-9\s-]{10,15}$/'],
            'current_password'      => 'required_with:new_password|nullable|string',
            'new_password'          => 'nullable|string|min:6|confirmed',
        ], [
            'phone.unique'                    => 'This phone number is already used by another account.',
            'phone.digits'                    => 'Phone number must be exactly 10 digits.',
            'whatsapp_order_number.regex'     => 'Enter a valid WhatsApp number, e.g. 9876543210 or +91 98765 43210.',
            'current_password.required_with'  => 'Enter your current password to set a new one.',
        ]);

        if ($request->filled('new_password')) {
            if (! Hash::check($request->current_password, $user->password)) {
                return response()->json(['message' => 'Current password is incorrect.', 'errors' => ['current_password' => ['Current password is incorrect.']]], 422);
            }
            $user->password = Hash::make($request->new_password);
        }

        $user->fill($request->only('name', 'phone', 'email'))->save();
        SystemSetting::set('whatsapp_order_number', trim((string) $request->whatsapp_order_number), 'branding');

        ActivityLog::record('update', 'profile', $user->id);

        return response()->json([
            'message'  => 'Profile saved.',
            'user'     => $user->fresh(),
            'branding' => BrandingController::data(),
        ]);
    }

    /** POST /admin/profile/logo or /admin/profile/favicon (multipart "file") */
    public function upload(Request $request, string $kind): JsonResponse
    {
        abort_unless(in_array($kind, ['logo', 'favicon'], true), 404);
        $request->validate([
            'file' => $kind === 'logo'
                ? 'required|file|mimes:png,jpg,jpeg,webp,svg|max:2048'
                : 'required|file|mimes:png,ico,svg,jpg,jpeg|max:512',
        ]);

        $key = "brand_{$kind}";
        if ($old = SystemSetting::get($key)) Storage::disk('public')->delete($old);
        $path = $request->file('file')->store('branding', 'public');
        SystemSetting::set($key, $path, 'branding');

        return response()->json(['message' => ucfirst($kind) . ' updated.', 'branding' => BrandingController::data()]);
    }

    public function remove(string $kind): JsonResponse
    {
        abort_unless(in_array($kind, ['logo', 'favicon'], true), 404);
        $key = "brand_{$kind}";
        if ($old = SystemSetting::get($key)) Storage::disk('public')->delete($old);
        SystemSetting::set($key, '', 'branding');

        return response()->json(['message' => ucfirst($kind) . ' removed.', 'branding' => BrandingController::data()]);
    }
}
