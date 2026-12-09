<?php

namespace App\Http\Controllers;

use App\Models\SystemSetting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class LegalContentController extends Controller
{
    private const KEY = 'legal_content';

    /** Public: return the saved Terms & Conditions / Privacy Policy content */
    public function show(): JsonResponse
    {
        $json = SystemSetting::get(self::KEY);
        $data = $json ? json_decode($json, true) : [];

        return response()->json($data ?: new \stdClass());
    }

    /** Admin: save the Terms & Conditions / Privacy Policy content */
    public function update(Request $request): JsonResponse
    {
        $data = $request->validate([
            'terms'   => 'nullable|string',
            'privacy' => 'nullable|string',
        ]);

        SystemSetting::set(self::KEY, json_encode($data), 'legal');

        return response()->json(['message' => 'Legal page content saved successfully.']);
    }
}
