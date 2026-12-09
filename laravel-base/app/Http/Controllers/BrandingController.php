<?php

namespace App\Http\Controllers;

use App\Models\SystemSetting;
use App\Models\User;
use Illuminate\Http\JsonResponse;

/** Public brand details used by every page: logo, favicon and the WhatsApp number for orders. */
class BrandingController extends Controller
{
    public static function data(): array
    {
        $whatsapp = SystemSetting::get('whatsapp_order_number')
            ?: User::where('role', 'admin')->orderBy('id')->value('phone'); // default: the admin's own number

        return [
            'business_name'   => SystemSetting::get('company_name') ?: config('app.name'),
            'logo'            => SystemSetting::get('brand_logo') ?: null,     // path on the public disk
            'favicon'         => SystemSetting::get('brand_favicon') ?: null,
            'whatsapp_number' => $whatsapp ?: null,
        ];
    }

    public function show(): JsonResponse
    {
        return response()->json(self::data());
    }
}
